"""The guardrails are the only thing standing between auto-send and a
blocklisted domain, so each one gets a test that proves it actually blocks.
"""

from __future__ import annotations

import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from selene_outreach import db  # noqa: E402
from selene_outreach.config import Settings  # noqa: E402
from selene_outreach.guardrails import check  # noqa: E402


@pytest.fixture()
def conn(tmp_path):
    c = db.connect(tmp_path / "t.sqlite3")
    yield c
    c.close()


def make_settings(**over) -> Settings:
    base = dict(
        gmail_user="selene.outreach@gmail.com",
        gmail_app_password="abcdabcdabcdabcd",

        outreach_from="Sean <sean@selenos.world>",
        daily_send_cap=5,
        per_domain_cooldown_days=90,
        complaint_rate_threshold=0.001,
        complaint_rate_min_sample=200,
    )
    base.update(over)
    return Settings(**base)


def add_send(conn, email, *, days_ago=0, outcome="sent"):
    when = datetime.now(timezone.utc) - timedelta(days=days_ago)
    conn.execute(
        "INSERT INTO prospects(email, source, created_at) VALUES (?,'t',?)",
        (email, db.now()),
    )
    pid = conn.execute(
        "SELECT id FROM prospects WHERE email = ?", (email,)
    ).fetchone()["id"]
    conn.execute(
        "INSERT INTO sends(prospect_id, email, domain, subject, body, sent_at, outcome)"
        " VALUES (?,?,?,'s','b',?,?)",
        (pid, email, email.split("@")[1], when.isoformat(timespec="seconds"), outcome),
    )


def test_allows_a_clean_address(conn):
    assert check(conn, make_settings(), "ada@waterboard.co.ke")


def test_pause_overrides_everything(conn):
    assert not check(conn, make_settings(paused=True), "ada@waterboard.co.ke")


def test_suppression_blocks(conn):
    db.suppress(conn, "ada@waterboard.co.ke", "unsubscribe")
    d = check(conn, make_settings(), "ada@waterboard.co.ke")
    assert not d and "suppression" in d.reason


def test_suppression_is_case_insensitive(conn):
    """A capitalised address is the same person. Missing this is how an
    unsubscribe silently fails to stick."""
    db.suppress(conn, "Ada@WaterBoard.co.ke", "unsubscribe")
    assert not check(conn, make_settings(), "ada@waterboard.co.ke")


def test_rejects_malformed_addresses(conn):
    for bad in ["", "n/a", "nobody", "a@b", "two @spaces.com"]:
        assert not check(conn, make_settings(), bad), bad


def test_blocks_role_addresses(conn):
    assert not check(conn, make_settings(), "noreply@waterboard.co.ke")
    assert not check(conn, make_settings(), "abuse@waterboard.co.ke")


def test_daily_cap(conn):
    s = make_settings(daily_send_cap=3)
    for i in range(3):
        add_send(conn, f"p{i}@d{i}.com")
    d = check(conn, s, "new@fresh.co.ke")
    assert not d and "daily cap" in d.reason


def test_domain_cooldown_blocks_a_colleague(conn):
    add_send(conn, "first@acme.co.ke", days_ago=10)
    d = check(conn, make_settings(), "second@acme.co.ke")
    assert not d and "cooldown" in d.reason


def test_domain_cooldown_expires(conn):
    add_send(conn, "first@acme.co.ke", days_ago=120)
    assert check(conn, make_settings(per_domain_cooldown_days=90), "second@acme.co.ke")


def test_kill_switch_trips_above_threshold(conn):
    s = make_settings(complaint_rate_min_sample=10, complaint_rate_threshold=0.05,
                      daily_send_cap=10_000, per_domain_cooldown_days=0)
    for i in range(18):
        add_send(conn, f"ok{i}@d{i}.com", days_ago=1)
    for i in range(2):
        add_send(conn, f"bad{i}@e{i}.com", days_ago=1, outcome="complained")
    d = check(conn, s, "new@fresh.co.ke")      # 2/20 = 10% > 5%
    assert not d and "complaint rate" in d.reason


def test_kill_switch_ignores_a_tiny_sample(conn):
    """One complaint out of three sends is 33% and means nothing. Tripping
    on it would halt a campaign permanently on its first bad address."""
    s = make_settings(complaint_rate_min_sample=200, daily_send_cap=10_000,
                      per_domain_cooldown_days=0)
    add_send(conn, "bad@e.com", days_ago=1, outcome="complained")
    add_send(conn, "ok1@f.com", days_ago=1)
    add_send(conn, "ok2@g.com", days_ago=1)
    assert check(conn, s, "new@fresh.co.ke")


def test_check_can_look_past_the_pause_for_diagnosis(conn):
    """`selene check` answers "why wouldn't we write to this person?".
    While paused, every address returns the same global reason, which is
    useless precisely when you are inspecting the list before going
    live."""
    s = make_settings(paused=True)
    db.suppress(conn, "gone@x.co.ke", "manual", "")

    assert not check(conn, s, "gone@x.co.ke")
    assert check(conn, s, "gone@x.co.ke").reason == "OUTREACH_PAUSED is set"

    d = check(conn, s, "gone@x.co.ke", ignore_pause=True)
    assert not d
    assert "suppression list" in d.reason

    assert check(conn, s, "ada@nakuruwater.co.ke", ignore_pause=True)


def test_a_real_send_still_obeys_the_pause(conn):
    """`check` and a dry run both look past the pause, so this asserts
    the thing that actually matters: a real run sends nothing while it is
    on. If that ever broke, the off switch would be decoration."""
    from selene_outreach.campaign import run
    from selene_outreach.prospects import Prospect, upsert

    upsert(conn, Prospect(email="ada@nakuruwater.co.ke", name="Ada",
                          company="Nakuru Water", role="Director",
                          country="Kenya", evidence="x", source="t"))

    class Exploding:
        name = "boom"

        def send(self, **kw):
            raise AssertionError("sent while paused")

    report = run(conn, make_settings(paused=True), Exploding(),
                 dry_run=False, sleep=False)
    assert report.sent == 0
    assert report.blocked >= 1


def test_a_dry_run_does_not_touch_the_database(conn):
    """Marking people 'skipped' during a preview would quietly drain the
    queue — you would preview once and find it empty the next day."""
    from selene_outreach.campaign import run
    from selene_outreach.prospects import Prospect, upsert

    upsert(conn, Prospect(email="noreply@x.co.ke", name="", company="X",
                          role="Director", country="Kenya", evidence="",
                          source="t"))
    before = conn.execute(
        "SELECT status FROM prospects WHERE email = 'noreply@x.co.ke'"
    ).fetchone()["status"]

    run(conn, make_settings(paused=True), None, dry_run=True, sleep=False)

    after = conn.execute(
        "SELECT status FROM prospects WHERE email = 'noreply@x.co.ke'"
    ).fetchone()["status"]
    assert after == before
