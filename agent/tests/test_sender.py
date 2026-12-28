"""The Gmail sender: what goes on the wire, and what we refuse to fake.

The interesting cases here are not "does SMTP work" — smtplib works. They
are the places where a plausible-looking shortcut produces mail that
silently lands in spam.
"""

from __future__ import annotations

import base64
import smtplib
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from selene_outreach.sender import (  # noqa: E402
    Attachment,
    GmailSender,
    SendError,
    build,
)

USER = "selene.outreach@gmail.com"


def test_build_requires_both_credentials():
    with pytest.raises(SendError, match="GMAIL_USER"):
        build(gmail_user=USER, gmail_app_password="")
    with pytest.raises(SendError, match="GMAIL_USER"):
        build(gmail_user="", gmail_app_password="abcd")


def test_from_is_rewritten_to_the_authenticated_account():
    """Putting sean@selenos.world in From: while authenticating as a Gmail
    account is forgery that fails DMARC. Google rewrites it anyway; doing
    it here means the message we log is the message that was sent."""
    s = GmailSender(USER, "pw")
    msg = s.build_message(
        sender="Selene Labs <sean@selenos.world>",
        to=["ada@nakuruwater.co.ke"],
        subject="hello",
        text="body",
    )
    assert msg["From"] == f"Selene Labs <{USER}>"


def test_display_name_survives_the_rewrite():
    """Signing off as Selene is the display name, which is honest and
    allowed. Losing it would make the mail look like a stranger's."""
    s = GmailSender(USER, "pw")
    msg = s.build_message(sender="Selene Labs <x@y.com>", to=["a@b.co"], subject="s")
    assert msg["From"].startswith("Selene Labs <")


def test_reply_to_may_be_the_real_domain():
    s = GmailSender(USER, "pw")
    msg = s.build_message(
        sender=f"Selene Labs <{USER}>",
        to=["a@b.co"],
        subject="s",
        text="t",
        reply_to="sean@selenos.world",
    )
    assert msg["Reply-To"] == "sean@selenos.world"


def test_headers_cannot_smuggle_a_second_from():
    """A duplicate From: header makes the message malformed, and some
    receivers display the *first* one — which would undo the rewrite
    above with no error anywhere."""
    s = GmailSender(USER, "pw")
    msg = s.build_message(
        sender=f"Selene Labs <{USER}>",
        to=["a@b.co"],
        subject="s",
        text="t",
        headers={"From": "Someone Else <evil@x.com>", "List-Unsubscribe": "<mailto:x>"},
    )
    assert msg.get_all("From") == [f"Selene Labs <{USER}>"]
    assert msg["List-Unsubscribe"] == "<mailto:x>"


def test_message_id_is_on_our_domain():
    s = GmailSender(USER, "pw")
    msg = s.build_message(sender=USER, to=["a@b.co"], subject="s", text="t")
    assert msg["Message-ID"].endswith("@selenos.world>")


def test_attachments_are_decoded():
    s = GmailSender(USER, "pw")
    msg = s.build_message(
        sender=USER,
        to=["a@b.co"],
        subject="s",
        text="t",
        attachments=[
            Attachment(filename="a.txt", content_b64=base64.b64encode(b"hi").decode())
        ],
    )
    assert "a.txt" in [p.get_filename() for p in msg.iter_attachments()]


def test_auth_failure_explains_the_app_password(monkeypatch):
    """The likeliest setup mistake by far is using the account password.
    Gmail's own error says only 'Username and Password not accepted',
    which sends people hunting in the wrong place."""

    class FakeSMTP:
        def __init__(self, *a, **kw):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *exc):
            return False

        def starttls(self):
            pass

        def login(self, user, password):
            raise smtplib.SMTPAuthenticationError(535, b"Username and Password")

    monkeypatch.setattr(smtplib, "SMTP", FakeSMTP)
    with pytest.raises(SendError, match="App Password"):
        GmailSender(USER, "pw").send(
            sender=USER, to=["a@b.co"], subject="s", text="t"
        )


def test_successful_send_returns_the_message_id(monkeypatch):
    seen = {}

    class FakeSMTP:
        def __init__(self, host, port, timeout=None):
            seen["host"] = host
            seen["port"] = port

        def __enter__(self):
            return self

        def __exit__(self, *exc):
            return False

        def starttls(self):
            seen["tls"] = True

        def login(self, user, password):
            seen["user"] = user

        def send_message(self, msg):
            seen["msg"] = msg

    monkeypatch.setattr(smtplib, "SMTP", FakeSMTP)
    mid = GmailSender(USER, "pw").send(
        sender=f"Selene Labs <{USER}>", to=["a@b.co"], subject="s", text="t"
    )
    assert seen["host"] == "smtp.gmail.com" and seen["port"] == 587
    assert seen["tls"] is True
    assert seen["user"] == USER
    assert mid == seen["msg"]["Message-ID"]
