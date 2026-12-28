"""Whether a given message is allowed to be sent.

One function, `check`, is the only gate in the package. Nothing else calls
Resend's send endpoint for outreach. That is the design: a guardrail you can
route around is decoration, so there is exactly one door.

The checks run cheapest-and-most-absolute first, so a paused system does no
database work and an address on the suppression list is never scored.

Why these specific checks, since outreach from selenos.world shares a
reputation with StudyOS's password resets and receipts — if this mail gets
the domain filtered, students stop receiving verification codes:

  paused            A human needs a switch that beats every other rule.
  suppression       Someone asked to be left alone. Nothing overrides it.
  complaint rate    Rising complaints are the signal a provider acts on.
                    Stopping at 0.1% is early; being blocklisted is not
                    something you recover from in a week.
  daily cap         A volume spike is the single strongest spam signal.
  domain cooldown   Three people at one company hearing from us in a week
                    reads as a machine, because it is one.
  valid address     Bouncing off a typo costs reputation for nothing.
"""

from __future__ import annotations

import re
import sqlite3
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from .config import Settings
from .db import complaint_rate, is_suppressed, last_send_to_domain, sends_today

# Deliberately loose. This rejects obvious junk ("no email", "n/a",
# "foo@bar") without pretending to implement RFC 5322, which no regex does.
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s.]+\.[^@\s]{2,}$")

# Addresses that are a person's job to read but nobody's to be solicited at.
# Mailing these is the fastest route to a complaint from someone who never
# chose to hear from us.
ROLE_PREFIXES = {
    "abuse", "postmaster", "noreply", "no-reply", "donotreply",
    "security", "privacy", "legal", "dpo", "unsubscribe", "spam",
}


@dataclass(frozen=True)
class Decision:
    allowed: bool
    reason: str = ""

    def __bool__(self) -> bool:
        return self.allowed


ALLOWED = Decision(True)


def domain_of(email: str) -> str:
    return email.rsplit("@", 1)[-1].strip().lower() if "@" in email else ""


def check(
    conn: sqlite3.Connection,
    settings: Settings,
    email: str,
    *,
    ignore_pause: bool = False,
) -> Decision:
    """The single gate. Returns a Decision; never raises for a normal 'no'.

    `ignore_pause` exists for `selene check`, and for nothing else. The
    pause is global, so while it is on it masks every address-specific
    reason behind the same answer — which makes the one command for
    asking "why wouldn't we write to this person?" useless exactly when
    you are most likely to be asking: before the first real send.

    The send loop never passes it. That is enforced by a test, because an
    `ignore_pause=True` that drifted into `campaign.run` would turn the
    hard off switch into a suggestion.
    """
    email = (email or "").strip().lower()

    if settings.paused and not ignore_pause:
        return Decision(False, "OUTREACH_PAUSED is set")

    if not EMAIL_RE.match(email):
        return Decision(False, f"not a usable address: {email!r}")

    local = email.split("@", 1)[0]
    if local in ROLE_PREFIXES:
        return Decision(False, f"role address ({local}@)")

    if is_suppressed(conn, email):
        return Decision(False, "on the suppression list")

    # Kill switch. Only meaningful once there is a sample worth the name —
    # one complaint out of three sends is 33% and tells you nothing.
    complaints, total = complaint_rate(conn)
    if total >= settings.complaint_rate_min_sample:
        rate = complaints / total
        if rate > settings.complaint_rate_threshold:
            return Decision(
                False,
                f"complaint rate {rate:.3%} over {total} sends exceeds "
                f"{settings.complaint_rate_threshold:.3%} — sending halted",
            )

    sent = sends_today(conn)
    if sent >= settings.daily_send_cap:
        return Decision(False, f"daily cap reached ({sent}/{settings.daily_send_cap})")

    domain = domain_of(email)
    last = last_send_to_domain(conn, domain)
    if last is not None:
        if last.tzinfo is None:
            last = last.replace(tzinfo=timezone.utc)
        cooldown = timedelta(days=settings.per_domain_cooldown_days)
        if datetime.now(timezone.utc) - last < cooldown:
            days = (datetime.now(timezone.utc) - last).days
            return Decision(
                False,
                f"{domain} was contacted {days}d ago; cooldown is "
                f"{settings.per_domain_cooldown_days}d",
            )

    return ALLOWED
