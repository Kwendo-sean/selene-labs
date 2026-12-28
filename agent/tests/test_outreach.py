from __future__ import annotations

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from selene_outreach import db  # noqa: E402
from selene_outreach.campaign import run  # noqa: E402
from selene_outreach.compose import compose  # noqa: E402
from selene_outreach.config import Settings  # noqa: E402
from selene_outreach.prospects import Prospect, upsert  # noqa: E402
from selene_outreach.scoring import score  # noqa: E402


@pytest.fixture()
def conn(tmp_path):
    c = db.connect(tmp_path / "t.sqlite3")
    yield c
    c.close()


def settings(**over) -> Settings:
    base = dict(
        gmail_user="selene.outreach@gmail.com",
        gmail_app_password="abcdabcdabcdabcd",

        outreach_from="Sean <sean@selenos.world>",
        daily_send_cap=10,
        per_domain_cooldown_days=90,
    )
    base.update(over)
    return Settings(**base)


class FakeSender:
    def __init__(self):
        self.sent = []

    def send(self, **kw):
        self.sent.append(kw)
        return f"msg_{len(self.sent)}"


# ── scoring ──────────────────────────────────────────────────────────────


def test_sector_match_outranks_seniority_alone():
    water = score(company="Nakuru Water Utility", role="Operations Lead", country="Kenya")
    ceo = score(company="Blue Sky Media", role="CEO", country="Kenya")
    assert water.score > ceo.score


def test_exclusions_are_absolute():
    s = score(company="Crypto Forex Capital", role="CEO", country="Kenya")
    assert s.score == 0.0 and "excluded" in s.why


def test_score_explains_itself():
    """Auto-send means nobody reads each message first, so why a stranger
    was contacted has to be reconstructable afterwards."""
    s = score(company="Kiambu Dairy Cooperative", role="Founder", country="Kenya")
    assert s.why and s.score > 0


# ── compose ──────────────────────────────────────────────────────────────


def test_every_message_offers_a_way_out(conn):
    """RFC 8058 one-click needs an HTTPS endpoint and there is no server
    to host one. The mailto form still gives Gmail an unsubscribe
    affordance, and the alternative people reach for is the spam button,
    which costs the sending account far more than an opt-out does."""
    d = compose(settings(), email="a@b.co.ke", name="Ada", company="Acme",
                evidence=None)
    assert d.headers["List-Unsubscribe"].startswith("<mailto:")
    assert "unsubscribe" in d.headers["List-Unsubscribe"]


def test_the_body_promises_an_opt_out_that_a_human_must_honour(conn):
    """Nothing automates this now: the reply lands in an inbox and
    somebody runs `selene suppress`. If the sentence disappears from the
    template, the suppression list stops growing and no test elsewhere
    would notice."""
    d = compose(settings(), email="a@b.co.ke", name="", company="", evidence=None)
    assert "reply" in d.text.lower()
    assert "won't write again" in d.text


# ── the loop ─────────────────────────────────────────────────────────────


def test_send_loop_respects_the_cap_and_records_sends(conn):
    for i in range(6):
        upsert(conn, Prospect(email=f"p{i}@firm{i}.co.ke", company="Water Utility",
                              role="Director", country="Kenya", source="t"))
    r = FakeSender()
    report = run(conn, settings(daily_send_cap=3), r, sleep=False)
    assert report.sent == 3
    assert len(r.sent) == 3
    assert db.sends_today(conn) == 3


def test_send_loop_never_mails_a_suppressed_address(conn):
    upsert(conn, Prospect(email="gone@firm.co.ke", company="Water", source="t"))
    db.suppress(conn, "gone@firm.co.ke", "unsubscribe")
    r = FakeSender()
    report = run(conn, settings(), r, sleep=False)
    assert r.sent == []
    assert report.blocked == 1


def test_dry_run_sends_nothing(conn):
    upsert(conn, Prospect(email="a@firm.co.ke", company="Water", source="t"))
    r = FakeSender()
    run(conn, settings(), r, dry_run=True, sleep=False)
    assert r.sent == []


def test_reimport_does_not_requeue_someone_already_mailed(conn):
    """A re-run of the same CSV must not mail the same person twice."""
    p = Prospect(email="a@firm.co.ke", company="Water", source="t")
    assert upsert(conn, p) is True
    conn.execute("UPDATE prospects SET status = 'sent' WHERE email = ?", (p.email,))
    assert upsert(conn, p) is False
    row = conn.execute("SELECT status FROM prospects WHERE email = ?", (p.email,)).fetchone()
    assert row["status"] == "sent"


# ── regressions caught by the first end-to-end run ───────────────────────


def test_scoring_rationale_never_reaches_the_recipient(conn):
    """The fit rationale is internal. It was being appended to `evidence`,
    which is interpolated into the message body, so a real prospect would
    have read "[fit: sector 1.0, role 1.0, geo 1.0]" in their email."""
    upsert(conn, Prospect(email="ada@nakuruwater.co.ke", name="Ada",
                          company="Nakuru Water Utility", role="Director",
                          country="Kenya", evidence="Saw your metering tender.",
                          source="t"))
    row = conn.execute("SELECT * FROM prospects WHERE email = ?",
                       ("ada@nakuruwater.co.ke",)).fetchone()
    assert row["evidence"] == "Saw your metering tender."
    assert "fit:" not in row["evidence"]
    assert row["fit_reason"]            # kept, just not in the copy

    d = compose(settings(), email=row["email"], name=row["name"],
                company=row["company"], evidence=row["evidence"])
    for leak in ("fit:", "sector ", "geo ", "score"):
        assert leak not in d.text, f"{leak!r} leaked into the email body"


def test_excluded_prospect_is_never_drafted(conn):
    """A zero score means an exclusion matched. The send loop used to draft
    it anyway, because it only filtered on status."""
    upsert(conn, Prospect(email="joe@cryptoforex.com", name="Joe",
                          company="Crypto Forex Capital", role="CEO",
                          country="Kenya", source="t"))
    row = conn.execute("SELECT status, score FROM prospects WHERE email = ?",
                       ("joe@cryptoforex.com",)).fetchone()
    assert row["score"] == 0.0
    assert row["status"] == "excluded"

    r = FakeSender()
    report = run(conn, settings(), r, sleep=False)
    assert r.sent == []
    assert report.considered == 0
