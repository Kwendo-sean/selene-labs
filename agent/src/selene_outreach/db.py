"""Storage.

SQLite, via the standard library. No ORM: the schema is six tables and the
queries are short, and an ORM here would be more code to read than the SQL
it hides.

The suppression list is the most important table in this package. It is
checked before every single send, it is append-only in practice, and nothing
removes a row from it automatically. Getting that wrong is how a studio ends
up mailing someone who asked to be left alone.
"""

from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Iterator

SCHEMA = """
CREATE TABLE IF NOT EXISTS prospects (
    id            INTEGER PRIMARY KEY,
    email         TEXT NOT NULL UNIQUE,
    name          TEXT,
    company       TEXT,
    domain        TEXT,
    role          TEXT,
    country       TEXT,
    source        TEXT NOT NULL,
    evidence      TEXT,              -- the human hook; THIS GOES IN THE EMAIL
    fit_reason    TEXT,              -- internal scoring rationale; never sent
    score         REAL NOT NULL DEFAULT 0,
    status        TEXT NOT NULL DEFAULT 'new',
                                     -- new | queued | sent | replied
                                     -- | skipped | excluded
    created_at    TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_prospects_status ON prospects(status);
CREATE INDEX IF NOT EXISTS idx_prospects_domain ON prospects(domain);

CREATE TABLE IF NOT EXISTS sends (
    id            INTEGER PRIMARY KEY,
    prospect_id   INTEGER NOT NULL REFERENCES prospects(id),
    email         TEXT NOT NULL,
    domain        TEXT,
    subject       TEXT NOT NULL,
    body          TEXT NOT NULL,
    provider_id   TEXT,              -- Resend message id
    sent_at       TEXT NOT NULL,
    outcome       TEXT NOT NULL DEFAULT 'sent'
                                     -- sent | delivered | bounced | complained
);
CREATE INDEX IF NOT EXISTS idx_sends_sent_at ON sends(sent_at);
CREATE INDEX IF NOT EXISTS idx_sends_domain  ON sends(domain);
CREATE INDEX IF NOT EXISTS idx_sends_outcome ON sends(outcome);

-- Append-only. Nothing in this package deletes from it.
CREATE TABLE IF NOT EXISTS suppressions (
    email         TEXT PRIMARY KEY,
    reason        TEXT NOT NULL,     -- unsubscribe | bounce | complaint | manual
    note          TEXT,
    created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
    id            INTEGER PRIMARY KEY,
    kind          TEXT NOT NULL,
    detail        TEXT,
    created_at    TEXT NOT NULL
);
"""


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def connect(path: Path) -> sqlite3.Connection:
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, isolation_level=None)
    conn.row_factory = sqlite3.Row
    # WAL so a long send loop does not block the webhook endpoint.
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    conn.executescript(SCHEMA)
    return conn


@contextmanager
def session(path: Path) -> Iterator[sqlite3.Connection]:
    conn = connect(path)
    try:
        yield conn
    finally:
        conn.close()


# ── Suppression ──────────────────────────────────────────────────────────


def suppress(conn: sqlite3.Connection, email: str, reason: str, note: str = "") -> None:
    """Add an address to the suppression list. Idempotent; never overwrites
    an earlier reason, because the first reason is the honest one."""
    conn.execute(
        "INSERT OR IGNORE INTO suppressions(email, reason, note, created_at) "
        "VALUES (?, ?, ?, ?)",
        (email.strip().lower(), reason, note, now()),
    )


def is_suppressed(conn: sqlite3.Connection, email: str) -> bool:
    row = conn.execute(
        "SELECT 1 FROM suppressions WHERE email = ?", (email.strip().lower(),)
    ).fetchone()
    return row is not None


# ── Counters the guardrails rely on ──────────────────────────────────────


def sends_today(conn: sqlite3.Connection) -> int:
    start = datetime.now(timezone.utc).replace(
        hour=0, minute=0, second=0, microsecond=0
    )
    row = conn.execute(
        "SELECT COUNT(*) AS n FROM sends WHERE sent_at >= ?",
        (start.isoformat(timespec="seconds"),),
    ).fetchone()
    return int(row["n"])


def last_send_to_domain(conn: sqlite3.Connection, domain: str) -> datetime | None:
    if not domain:
        return None
    row = conn.execute(
        "SELECT MAX(sent_at) AS t FROM sends WHERE domain = ?", (domain.lower(),)
    ).fetchone()
    if not row or not row["t"]:
        return None
    return datetime.fromisoformat(row["t"])


def complaint_rate(conn: sqlite3.Connection, window_days: int = 30) -> tuple[int, int]:
    """Return (complaints, total) over the window. Caller decides the ratio,
    because a rate computed from four sends is not a rate."""
    since = (datetime.now(timezone.utc) - timedelta(days=window_days)).isoformat(
        timespec="seconds"
    )
    row = conn.execute(
        "SELECT COUNT(*) AS total, "
        "SUM(CASE WHEN outcome = 'complained' THEN 1 ELSE 0 END) AS complaints "
        "FROM sends WHERE sent_at >= ?",
        (since,),
    ).fetchone()
    return int(row["complaints"] or 0), int(row["total"] or 0)


def log(conn: sqlite3.Connection, kind: str, detail: str = "") -> None:
    conn.execute(
        "INSERT INTO events(kind, detail, created_at) VALUES (?, ?, ?)",
        (kind, detail, now()),
    )


def today() -> date:
    return datetime.now(timezone.utc).date()
