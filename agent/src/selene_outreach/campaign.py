"""The send loop.

Walks queued prospects in score order and sends to the ones the guardrails
allow, pausing between each. It is deliberately boring: all the judgement
lives in guardrails.check and scoring, so this file is just sequencing.

Pacing matters more than it looks. Twenty-five messages dispatched in four
seconds and twenty-five spread over the working day are identical in volume
and completely different in how a receiving server reads them.
"""

from __future__ import annotations

import logging
import sqlite3
import time
from dataclasses import dataclass

from .compose import compose
from .config import Settings
from .db import log, now
from .guardrails import check, domain_of
from .sender import SendError, Sender

logger = logging.getLogger(__name__)


@dataclass
class RunReport:
    considered: int = 0
    sent: int = 0
    blocked: int = 0
    failed: int = 0
    reasons: dict[str, int] | None = None

    def __post_init__(self) -> None:
        if self.reasons is None:
            self.reasons = {}

    def note(self, reason: str) -> None:
        assert self.reasons is not None
        key = reason.split(" (")[0].split(" —")[0][:60]
        self.reasons[key] = self.reasons.get(key, 0) + 1

    def summary(self) -> str:
        bits = [
            f"considered {self.considered}",
            f"sent {self.sent}",
            f"blocked {self.blocked}",
            f"failed {self.failed}",
        ]
        line = ", ".join(bits)
        if self.reasons:
            detail = "; ".join(f"{k}: {v}" for k, v in sorted(self.reasons.items()))
            line += f"\n  blocked because — {detail}"
        return line


def run(
    conn: sqlite3.Connection,
    settings: Settings,
    sender: Sender | None,   # None only when dry_run; see cli.cmd_send
    *,
    limit: int | None = None,
    dry_run: bool = False,
    sleep: bool = True,
) -> RunReport:
    """Send to queued prospects, newest-scoring first."""
    report = RunReport()

    if not settings.outreach_from and not dry_run:
        raise RuntimeError(
            "OUTREACH_FROM is not set; refusing to send. Outreach must not "
            "silently fall back to the transactional sender address."
        )

    cap = limit if limit is not None else settings.daily_send_cap
    rows = conn.execute(
        "SELECT * FROM prospects WHERE status IN ('new','queued') "
        "ORDER BY score DESC, id ASC LIMIT ?",
        (cap * 4,),  # over-fetch: many will be blocked
    ).fetchall()

    for row in rows:
        if report.sent >= cap:
            break
        report.considered += 1
        email = row["email"]

        # A dry run sends nothing, so the global pause has nothing to
        # protect against here — and letting it mask the address-specific
        # reasons would make the one safe way to preview a campaign
        # print nothing but "paused" over and over.
        decision = check(conn, settings, email, ignore_pause=dry_run)
        if not decision:
            report.blocked += 1
            report.note(decision.reason)
            if not dry_run:
                # A dry run must not touch the database. Marking people
                # 'skipped' during a preview would quietly drain the queue.
                conn.execute(
                    "UPDATE prospects SET status = 'skipped' WHERE id = ?",
                    (row["id"],),
                )
                log(conn, "outreach.blocked", f"{email}: {decision.reason}")
            logger.info("skip %s — %s", email, decision.reason)
            continue

        draft = compose(
            settings,
            email=email,
            name=row["name"],
            company=row["company"],
            evidence=row["evidence"],
        )

        if dry_run:
            report.sent += 1
            print(f"\n--- would send to {email} ---")
            print(f"Subject: {draft.subject}\n")
            print(draft.text)
            continue

        try:
            provider_id = sender.send(
                sender=settings.outreach_from,
                to=[email],
                subject=draft.subject,
                text=draft.text,
                reply_to=settings.outreach_reply_to or None,
                headers=draft.headers,
            )
        except SendError as exc:
            report.failed += 1
            logger.error("send to %s failed: %s", email, exc)
            log(conn, "outreach.failed", f"{email}: {exc}")
            continue

        conn.execute(
            "INSERT INTO sends(prospect_id, email, domain, subject, body, "
            "provider_id, sent_at, outcome) VALUES (?,?,?,?,?,?,?, 'sent')",
            (
                row["id"],
                email,
                domain_of(email),
                draft.subject,
                draft.text,
                provider_id,
                now(),
            ),
        )
        conn.execute("UPDATE prospects SET status = 'sent' WHERE id = ?", (row["id"],))
        report.sent += 1
        logger.info("sent to %s (%s)", email, provider_id)

        if sleep and report.sent < cap:
            time.sleep(settings.send_interval_seconds)

    return report
