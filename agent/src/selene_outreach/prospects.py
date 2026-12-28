"""Getting prospects into the queue.

Deliberately CSV-first. "An agent that goes and finds clients" is the part
everyone pictures, and it is also the part that, pointed at a scraper,
produces a list of strangers with no lawful basis for contact and a
complaint rate that gets the domain filtered.

So the pipeline is: a source produces candidates, scoring orders them, and
the guardrails decide what leaves. Adding a new source means implementing
`load_*` and nothing else — the rest of the system does not care where a
row came from, only that it is recorded.

Each row keeps `source` and `evidence`. Under both the Kenyan Data
Protection Act 2019 and GDPR you need to be able to say where an address
came from and why you contacted that person. "The agent found it" is not an
answer.
"""

from __future__ import annotations

import csv
import sqlite3
from dataclasses import dataclass
from pathlib import Path

from .db import log, now
from .guardrails import domain_of
from .scoring import score


@dataclass
class Prospect:
    email: str
    name: str = ""
    company: str = ""
    role: str = ""
    country: str = ""
    evidence: str = ""
    source: str = "manual"


def upsert(conn: sqlite3.Connection, p: Prospect) -> bool:
    """Insert a prospect. Returns True if newly added.

    Existing rows are left alone — in particular a prospect already marked
    'sent' is never reset to 'new' by a re-import, which would mail the
    same person twice from one careless CSV.
    """
    email = p.email.strip().lower()
    if not email:
        return False

    existing = conn.execute(
        "SELECT 1 FROM prospects WHERE email = ?", (email,)
    ).fetchone()
    if existing:
        return False

    s = score(company=p.company, role=p.role, country=p.country, blurb=p.evidence)

    # A zero score means an exclusion term matched, or nothing in the ICP
    # did. Either way it is parked, not queued: the send loop only ever
    # looks at 'new' and 'queued', so an excluded row cannot be drafted by
    # some later change to the ordering.
    status = "new" if s.score > 0 else "excluded"

    conn.execute(
        "INSERT INTO prospects(email, name, company, domain, role, country, "
        "source, evidence, fit_reason, score, status, created_at) "
        "VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
        (
            email,
            p.name.strip(),
            p.company.strip(),
            domain_of(email),
            p.role.strip(),
            p.country.strip(),
            p.source,
            # Kept clean. This string is interpolated into the message a
            # stranger reads, so the scoring rationale must not ride along
            # in it — that is how "[fit: sector 1.0]" ends up in an email.
            p.evidence.strip(),
            s.why,
            s.score,
            status,
            now(),
        ),
    )
    return True


def load_csv(conn: sqlite3.Connection, path: Path, source: str | None = None) -> tuple[int, int]:
    """Import a CSV. Returns (added, skipped).

    Expected columns (header row required, extras ignored):
        email, name, company, role, country, evidence
    """
    added = skipped = 0
    with path.open(newline="", encoding="utf-8-sig") as fh:
        reader = csv.DictReader(fh)
        if not reader.fieldnames or "email" not in [
            (f or "").strip().lower() for f in reader.fieldnames
        ]:
            raise ValueError(
                f"{path} has no 'email' column. Header was: {reader.fieldnames}"
            )
        for raw in reader:
            row = {(k or "").strip().lower(): (v or "").strip() for k, v in raw.items()}
            p = Prospect(
                email=row.get("email", ""),
                name=row.get("name", ""),
                company=row.get("company", ""),
                role=row.get("role", ""),
                country=row.get("country", ""),
                evidence=row.get("evidence", ""),
                source=source or f"csv:{path.name}",
            )
            if upsert(conn, p):
                added += 1
            else:
                skipped += 1
    log(conn, "prospects.import", f"{path.name}: +{added}, skipped {skipped}")
    return added, skipped
