Written for: Sean and Alfred, running this themselves.

# Selene outreach agent

Finds the handful of organisations worth writing to, scores them, and
sends a few short emails a day from a Gmail account, signed as Selene
Labs. There is no server, no webhook and no dashboard — it is a command
you run and a SQLite file it writes to.

## Setup, once

```bash
cd agent
python -m venv .venv
./.venv/Scripts/python.exe -m pip install -e ".[dev]"
cp .env.example .env     # then fill in GMAIL_APP_PASSWORD
```

The app password is the only fiddly part. It is **not** the Gmail
password — Google issues a separate 16-character one, and the option
only appears after 2-Step Verification is switched on:
myaccount.google.com → Security → 2-Step Verification → App passwords.

## Using it

```bash
selene import leads.csv          # columns: email,name,company,role,country,evidence
selene check ada@example.co.ke   # would we write to this person, and why not
selene send --dry-run            # print the exact messages, send nothing
selene send                      # actually send, respecting every guardrail
selene suppress someone@x.com    # never contact again
selene stats                     # where things stand
```

Always `--dry-run` first. It prints the real message for each person,
and reading three of them tells you more about whether the template is
working than any metric will.

## The part that matters

Nothing here is clever. The guardrails are the product, and they run in
one place — `guardrails.check()` — so there is no path to sending that
skips them:

| Gate | Why |
|---|---|
| `OUTREACH_PAUSED` | Hard off switch, checked first, ships on. |
| Address shape | Rejects `noreply@`, `info@`, `admin@` — mailboxes nobody chose to be solicited at. |
| Suppression list | Append-only. Nothing removes an address from it. |
| Daily cap | 15. See below. |
| Per-domain cooldown | 90 days. Three people at one company hearing from us in a week is how an account gets reported. |
| Complaint kill switch | Halts everything above 0.1%, and stays inactive below 200 sends because 1-in-4 is noise, not a rate. |

`selene check` runs exactly those gates, so it never drifts from what
`send` will do.

## What SMTP costs us, honestly

Sending through Gmail rather than an email platform means **no bounce
or complaint webhook**. SMTP reports that the server accepted the
message and nothing more. A bounce comes back as an ordinary reply in
the inbox; a spam complaint never comes back at all.

So the suppression list does not fill itself. Someone reads the replies
and runs `selene suppress`. At fifteen messages a day that is a real
but small job. At a thousand it would be negligence — which is why the
cap is low, and why raising it is a decision about how much mail a
person can actually read, not a throughput knob.

The opt-out is the same shape: the body promises that a reply saying
"no" ends it, and a human has to keep that promise. There is a test
asserting the sentence stays in the template, because if it vanished
nothing else would notice.

## From, and signing off as Selene

`From:` is `Sean Kwendo (Selene Labs) <seankwendo23@gmail.com>`.

The display name is Selene; the address is the Gmail account that
actually sent it. Putting `sean@selenos.world` in `From:` while
authenticating as Gmail is forgery — it fails DMARC and lands in spam.
Google rewrites it anyway, so the code does the rewrite up front and
logs what was really sent. `Reply-To` can still be any address.

## Deliberately not here

- **A dashboard.** It needed a server, and a status line you read in a
  terminal tells you the same thing.
- **A send button.** A one-click send is how pacing gets bypassed at
  11pm on a hunch, which is the behaviour the guardrails exist to stop.
- **Inbound mail handling.** The site's contact link is a plain
  `mailto:`. Mail goes straight to a real inbox with nothing in between.
- **Open and click tracking.** A pixel is what makes a personal note
  read as marketing, and we are sending fifteen a day.

## Before sending to anyone real

Kenya's Data Protection Act 2019 covers business contact data. Keep the
evidence field honest — it is the record of why this person was
contacted — and honour opt-outs the day they arrive.
