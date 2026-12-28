"""Who actually puts mail on the wire.

One sender, SMTP through a Google account. Brevo and Resend were here
once; they are bulk-sending platforms, right for the thousands of
transactional messages StudyOS sends and wrong for the handful of
genuinely personal notes this agent writes. A message from a Google
account with no tracking pixel, no click-wrapped links and no ESP
footer arrives as what it is — someone writing to you.

StudyOS still sends through Brevo. That lives in its own codebase and
has nothing to do with this one.
"""

from __future__ import annotations

import base64
import smtplib
from dataclasses import dataclass
from email.message import EmailMessage
from email.utils import formataddr, make_msgid
from typing import Protocol


class SendError(RuntimeError):
    pass


@dataclass(frozen=True)
class Attachment:
    filename: str
    content_b64: str


class Sender(Protocol):
    name: str

    def send(
        self,
        *,
        sender: str,
        to: list[str],
        subject: str,
        text: str | None = None,
        html: str | None = None,
        reply_to: str | list[str] | None = None,
        headers: dict[str, str] | None = None,
        attachments: list[Attachment] | None = None,
    ) -> str:
        """Send one message, return its Message-ID."""
        ...


def _split(addr: str) -> tuple[str, str]:
    """'Selene Labs <hello@selenos.world>' -> ('Selene Labs', 'hello@…')."""
    if "<" in addr and ">" in addr:
        name = addr[: addr.index("<")].strip().strip('"')
        email = addr[addr.index("<") + 1 : addr.index(">")].strip()
        return name or "Selene Labs", email
    return "Selene Labs", addr.strip()


class GmailSender:
    """Plain SMTP through a Google account.

    Two things this gives up compared to an ESP, and neither is quietly
    papered over:

    **No bounce or complaint webhook.** SMTP tells you the server
    accepted the message, nothing more. A bounce comes back as an
    ordinary reply in the sending inbox, and a spam complaint never
    comes back at all. So the suppression list no longer fills itself —
    somebody reads the inbox and runs `selene suppress`. At a few
    messages a day that is a person's job, and an honest one; at a
    thousand it would be negligence. The daily cap is what keeps those
    two facts compatible, which is why it is low and why raising it is
    not a free decision.

    **Google's own limits.** Roughly 500 recipients a day on a free
    account, and well before that, a pattern of near-identical mail to
    strangers is exactly what Google's filters are built to catch.

    `From:` carries a display name ("Selene Labs") over the Gmail
    address. That is ordinary, and it passes alignment because Google
    signs for the gmail.com domain it actually sent from. Putting
    `sean@selenos.world` in `From:` here would be forgery that fails
    DMARC and lands in spam — the display name is how you sign off as
    Selene honestly. `Reply-To` can still be a selenos.world address.
    """

    name = "gmail"

    def __init__(
        self,
        user: str,
        app_password: str,
        *,
        host: str = "smtp.gmail.com",
        port: int = 587,
        timeout: float = 30.0,
    ):
        self._user = user
        self._password = app_password
        self._host = host
        self._port = port
        self._timeout = timeout

    def close(self) -> None:
        return None

    def __enter__(self) -> "GmailSender":
        return self

    def __exit__(self, *exc: object) -> None:
        self.close()

    def build_message(
        self,
        *,
        sender: str,
        to: list[str],
        subject: str,
        text: str | None = None,
        html: str | None = None,
        reply_to: str | list[str] | None = None,
        headers: dict[str, str] | None = None,
        attachments: list[Attachment] | None = None,
    ) -> EmailMessage:
        display, from_email = _split(sender)
        # Google rewrites From: to the authenticated account regardless.
        # Doing it here means the message we log is the message that was
        # sent, rather than a hopeful fiction.
        if from_email.lower() != self._user.lower():
            from_email = self._user

        msg = EmailMessage()
        msg["From"] = formataddr((display, from_email))
        msg["To"] = ", ".join(to)
        msg["Subject"] = subject
        msg["Message-ID"] = make_msgid(domain="selenos.world")
        if reply_to:
            msg["Reply-To"] = reply_to[0] if isinstance(reply_to, list) else reply_to
        for key, value in (headers or {}).items():
            if key.lower() in {"from", "to", "subject", "message-id", "reply-to"}:
                continue
            msg[key] = value

        msg.set_content(text or "")
        if html:
            msg.add_alternative(html, subtype="html")
        for a in attachments or []:
            msg.add_attachment(
                base64.b64decode(a.content_b64),
                maintype="application",
                subtype="octet-stream",
                filename=a.filename,
            )
        return msg

    def send(self, **kw) -> str:
        msg = self.build_message(**kw)
        try:
            with smtplib.SMTP(self._host, self._port, timeout=self._timeout) as smtp:
                smtp.starttls()
                smtp.login(self._user, self._password)
                smtp.send_message(msg)
        except smtplib.SMTPAuthenticationError as exc:
            raise SendError(
                "Gmail rejected the login. This needs a 16-character App "
                "Password from a Google account with 2-Step Verification "
                "switched on — the normal account password always fails "
                f"here. ({exc.smtp_code})"
            ) from exc
        except (smtplib.SMTPException, OSError) as exc:
            raise SendError(f"Gmail SMTP: {exc}") from exc
        return str(msg["Message-ID"])


def build(*, gmail_user: str, gmail_app_password: str) -> Sender:
    if not (gmail_user and gmail_app_password):
        raise SendError(
            "GMAIL_USER and GMAIL_APP_PASSWORD must both be set. The app "
            "password comes from the Google account's security settings "
            "and needs 2-Step Verification enabled first."
        )
    return GmailSender(gmail_user, gmail_app_password)
