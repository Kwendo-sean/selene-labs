"""Writing the email.

Short, specific, and obviously from a person. The template takes one piece
of evidence about the prospect — the thing that made them worth contacting —
and leads with it, because an opening line that could have been sent to
anyone is the thing recipients recognise as bulk.

Opting out is a reply, not a link. RFC 8058 one-click needs an HTTPS
endpoint and there is no longer a server to host one; a `mailto:`
List-Unsubscribe is the form that works without infrastructure, and it
is what the body promises too. The promise is load-bearing — someone
replies "no", a human runs `selene suppress`, and the suppression list
is the only thing standing between a bad week and a burned domain.
"""

from __future__ import annotations

from dataclasses import dataclass

from .config import Settings


@dataclass
class Draft:
    subject: str
    text: str
    headers: dict[str, str]


BODY = """\
{greeting}

{hook}

I'm {sender_name} at Selene Labs, a product studio in Nairobi. We build
software for places the usual tooling gives up on — water networks,
cooperative weighbridges, lecture halls, cameras with no signal. Five
products of ours are live and in daily use.

{ask}

If this isn't relevant, reply with "no" and I won't write again.

{sender_name}
Selene Labs — {site}
"""


def compose(
    settings: Settings,
    *,
    email: str,
    name: str | None,
    company: str | None,
    evidence: str | None,
    sender_name: str = "Sean",
) -> Draft:
    first = (name or "").strip().split(" ")[0]
    greeting = f"Hi {first}," if first else "Hi,"

    if evidence:
        hook = evidence.strip()
    elif company:
        hook = (
            f"I came across {company} and wanted to ask how you're handling "
            "the software side of it."
        )
    else:
        hook = "I wanted to ask how you're handling the software side of things."

    ask = (
        "Worth a thirty-minute call to see whether there's anything here for "
        "you? No deck — bring the problem as it actually is."
    )

    subject = (
        f"{company} — software for the field" if company else "Software for the field"
    )

    text = BODY.format(
        greeting=greeting,
        hook=hook,
        ask=ask,
        sender_name=sender_name,
        site=settings.public_base_url.replace("https://", ""),
    )
    headers = {
        # The mailto form of RFC 2369. Gmail surfaces it as an unsubscribe
        # affordance, which matters because the alternative people reach
        # for is the spam button — and that costs the sending domain far
        # more than an opt-out does.
        "List-Unsubscribe": f"<mailto:{settings.gmail_user}?subject=unsubscribe>",
    }

    return Draft(subject=subject, text=text, headers=headers)
