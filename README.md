# Selene Labs

The company site at `selenos.world`, plus the outreach agent that feeds it leads.

> **Status: scaffold.** The structure is in place; the content isn't. Nothing
> here is deployable yet. See [What's blocked](#whats-blocked).

## Layout

```
SeleneLabs/
├── web/      Next.js 16 · TypeScript · Tailwind · App Router — the site
└── agent/    Python — prospect discovery, email generation, sending
```

Two runtimes, one repo. They share nothing at runtime: the agent is a
standalone service the site never calls. They're together because they're one
product decision — the site is the pitch, the agent is the distribution.

## The site

`selenos.world` was freed up when Selene StudyOS moved to
`study.selenos.world`. The apex is now Selene Labs: a company profile covering
everything the studio has built, ending in a clear call to work together.

**Design direction — editorial, after Hermès.** Not a template. Each project is
a chapter with its own art direction, not a card in a grid. Enormous
whitespace, large imagery, one accent colour used sparingly, display serif over
a quiet sans, motion that rewards scrolling rather than decorating it.

This style has a hard dependency on **imagery**. Without a strong visual per
project it reads as an empty page rather than a confident one. Gathering those
assets is the critical path, not the code.

### Deployment

The apex is served by the host nginx on the existing VPS, from
`/srv/selene-www`. See `AkilliFinal/deploy/nginx-selene.conf` — the apex
`location /` already serves that directory with `try_files ... =404`.

A Next.js site needs one of:

- **Static export** (`output: 'export'`) — drops into `/srv/selene-www`
  unchanged, no new process, works with the nginx config exactly as it stands.
  Rules out server components that fetch at request time, ISR, and route
  handlers.
- **A Node process** behind nginx on a new port, like the StudyOS container.
  Needs a new upstream and a systemd unit or container.

Static export is the default assumption until something needs otherwise. The
contact form is the likely forcing function — it can post to the agent's API
instead of a Next route handler, which keeps the export viable.

## The outreach agent

Finds potential clients, researches them, writes an email, and sends it.

**Autonomy: auto-send within rules.** Chosen deliberately over draft-review.
The tradeoff accepted is that a wrong claim about a prospect goes out unseen,
so the guardrails below are not optional — they're what makes auto-send
survivable.

**Sending domain: `selenos.world`.** Also a deliberate choice, made with the
risk stated. That domain carries StudyOS's transactional mail — password
resets, email verification, Paystack receipts. Cold outreach and transactional
mail sharing a reputation means an outreach problem becomes a product outage:
students stop receiving verification codes. Everything in the guardrail list
exists to keep that from happening.

### Guardrails (required, not optional)

| Guardrail | Why |
|---|---|
| Hard daily send cap | Volume spikes are the single strongest spam signal. |
| Automatic suppression on bounce | Repeatedly mailing dead addresses wrecks reputation fast. |
| Automatic suppression on complaint | One complaint is noise; an untracked complaint rate is a blocklisting. |
| Complaint-rate kill switch | Halts **all** outreach above a threshold, before the damage reaches transactional mail. |
| RFC 8058 one-click unsubscribe | Required by Gmail and Yahoo for bulk senders. Without it, mail is filtered on arrival. |
| Global suppression list, checked pre-send | An unsubscribe that doesn't stick is the fastest route to a complaint. |
| Per-domain and per-recipient cooldown | Stops the same company being hit repeatedly by different campaigns. |
| Send-rate throttle | Steady trickle, never a burst. |

The kill switch is the important one: it protects StudyOS, not just the
campaign. It must be able to stop outreach without stopping transactional mail.

### Legal

Cold B2B outreach is lawful in most places with conditions attached. Relevant
here: Kenya's Data Protection Act 2019 (prospects and the sender are Kenyan),
GDPR (any EU prospect), and CAN-SPAM (any US prospect). In practice this means
a real postal address in the footer, honest headers and subject lines, a
working unsubscribe honoured promptly, and a lawful basis recorded for holding
each prospect's data.

Prospect data is personal data. It never goes in git — see `.gitignore`.

## What's blocked

Content, not code:

- **Project list.** What each of the ~12 hostnames on the server actually is,
  who it was for, whether it's live, and whether the client can be named.
  Anything under NDA must be flagged before it goes near the site.
- **Imagery.** At least one strong visual per project.
- **Team.** Names, roles, photos or not.
- **The CTA.** Email, Calendly, or form — and what's being sold.
- **Legal entity name** for the footer, and whether it's registered in Kenya.
- **For the agent:** the ideal customer profile, where prospects come from, and
  which email provider to send through (StudyOS uses Resend — likely but not
  confirmed).

## Development

```bash
cd web && npm run dev      # http://localhost:3000
```

The agent is a skeleton; nothing to run yet.
