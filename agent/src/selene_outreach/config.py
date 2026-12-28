"""Configuration, read once from the environment.

Everything that differs between a laptop and the server lives here. Nothing
in this package reads os.environ directly, so a missing variable fails at
startup with a clear message rather than at 3am in the middle of a send.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()


class ConfigError(RuntimeError):
    """A required setting is missing or nonsensical."""


def _req(name: str) -> str:
    value = os.environ.get(name, "").strip()
    if not value:
        raise ConfigError(
            f"{name} is not set. Copy agent/.env.example to agent/.env and fill it in."
        )
    return value


def _int(name: str, default: int) -> int:
    raw = os.environ.get(name, "").strip()
    if not raw:
        return default
    try:
        return int(raw)
    except ValueError as exc:
        raise ConfigError(f"{name} must be a whole number, got {raw!r}") from exc


def _float(name: str, default: float) -> float:
    raw = os.environ.get(name, "").strip()
    if not raw:
        return default
    try:
        return float(raw)
    except ValueError as exc:
        raise ConfigError(f"{name} must be a number, got {raw!r}") from exc




@dataclass(frozen=True)
class Settings:
    # ── Sending ──────────────────────────────────────────────────────────
    #  SMTP through a Google account. The app password is not the account
    #  password: it is a 16-character credential issued per-application,
    #  and it only exists once 2-Step Verification is on.
    gmail_user: str
    #  Empty is allowed. Reading the state of the system should not
    #  require a credential that can send mail — `stats` and `check` work
    #  before the app password exists, and `send` fails loudly without it.
    gmail_app_password: str = ""

    # ── Outreach guardrails ──────────────────────────────────────────────
    outreach_from: str = ""
    outreach_reply_to: str = ""
    daily_send_cap: int = 25
    per_domain_cooldown_days: int = 90
    send_interval_seconds: int = 90
    complaint_rate_threshold: float = 0.001  # 0.1%
    complaint_rate_min_sample: int = 200
    #  Hard off switch. Set to 1 and nothing is sent, whatever else says.
    paused: bool = False

    # ── Service ──────────────────────────────────────────────────────────
    public_base_url: str = "https://selenos.world"
    db_path: Path = Path("data/selene.sqlite3")


def load() -> Settings:
    """Build Settings from the environment. Raises ConfigError if unusable."""
    settings = Settings(
        gmail_user=_req("GMAIL_USER"),
        gmail_app_password=os.environ.get("GMAIL_APP_PASSWORD", "").replace(" ", ""),
        outreach_from=os.environ.get("OUTREACH_FROM", "").strip(),
        outreach_reply_to=os.environ.get("OUTREACH_REPLY_TO", "").strip(),
        daily_send_cap=_int("DAILY_SEND_CAP", 25),
        per_domain_cooldown_days=_int("PER_DOMAIN_COOLDOWN_DAYS", 90),
        send_interval_seconds=_int("SEND_INTERVAL_SECONDS", 90),
        complaint_rate_threshold=_float("COMPLAINT_RATE_THRESHOLD", 0.001),
        complaint_rate_min_sample=_int("COMPLAINT_RATE_MIN_SAMPLE", 200),
        paused=os.environ.get("OUTREACH_PAUSED", "").strip() in {"1", "true", "yes"},
        public_base_url=os.environ.get("PUBLIC_BASE_URL", "https://selenos.world"),
        db_path=Path(os.environ.get("DB_PATH", "data/selene.sqlite3")),
    )
    return settings
