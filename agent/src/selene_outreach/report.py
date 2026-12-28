"""A page you can look at.

Written to a file, not served. The previous version of this was a
FastAPI route, which meant a port to remember, a process to leave
running and a thing to forget to stop — all so you could read six
numbers. `selene report` writes an HTML file and opens it; close the tab
and nothing is left behind.

It says less than the old one did on purpose. A dashboard that shows
every column the database has is a database browser, and reading it is
work. This answers four questions and stops:

    Is it on?  Who's next?  Who won't we write to, and why?  What's happened?

Deliberately missing: the complaint-rate arithmetic, the per-send event
log, provider internals. If you want those, the database is right there
and `sqlite3` prints them fine.
"""

from __future__ import annotations

import html
import sqlite3
from datetime import datetime, timezone

from .config import Settings
from .db import sends_today
from .guardrails import check

CSS = """
:root{--page:#faf9f7;--ink:#111;--dim:#6b6b73;--faint:#a0a0a8;
      --volt:#1a1aee;--line:#e4e2dd;--ok:#0d6e45;--no:#9a2b22}
*{box-sizing:border-box}
body{margin:0;background:var(--page);color:var(--ink);padding:0 6vw 90px;
     font:16px/1.6 ui-sans-serif,system-ui,-apple-system,Segoe UI,sans-serif}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
header{padding:52px 0 38px}
h1{font-size:13px;letter-spacing:.2em;text-transform:uppercase;
   color:var(--dim);margin:0 0 26px;font-weight:500}
.state{font-size:clamp(30px,5vw,46px);line-height:1.15;margin:0;
       letter-spacing:-.02em}
.state b{color:var(--volt);font-weight:600}
.state.off b{color:var(--ink)}
.sub{color:var(--dim);margin:14px 0 0;max-width:46ch}
section{padding:34px 0;border-top:1px solid var(--line)}
h2{font-size:13px;letter-spacing:.14em;text-transform:uppercase;
   color:var(--dim);margin:0 0 20px;font-weight:500}
ol,ul{margin:0;padding:0;list-style:none}
li{padding:16px 0;border-bottom:1px solid var(--line);display:flex;
   gap:18px;align-items:baseline;flex-wrap:wrap}
li:last-child{border-bottom:0}
.who{font-weight:600;min-width:220px;flex:1}
.who small{display:block;font-weight:400;color:var(--dim);font-size:14px}
.why{flex:2;min-width:260px;color:var(--dim);font-size:15px}
.tag{font-size:12px;letter-spacing:.06em;text-transform:uppercase;
     white-space:nowrap}
.tag.y{color:var(--ok)}
.tag.n{color:var(--no)}
.addr{font-family:ui-monospace,monospace;font-size:13.5px;color:var(--faint)}
.empty{color:var(--faint)}
footer{padding-top:34px;border-top:1px solid var(--line);color:var(--faint);
       font-size:13.5px;line-height:1.8}
footer code{background:#fff;border:1px solid var(--line);padding:1px 6px;
            font-size:12.5px}
@media(max-width:620px){.who,.why{min-width:100%}li{gap:6px}}
"""


def _e(v) -> str:
    return html.escape(str(v if v is not None else ""))


def render(conn: sqlite3.Connection, s: Settings) -> str:
    sent = sends_today(conn)
    left = max(0, s.daily_send_cap - sent)

    rows = conn.execute(
        "SELECT * FROM prospects WHERE status IN ('new','queued') "
        "ORDER BY score DESC, id ASC LIMIT 40"
    ).fetchall()

    nexts, blocked = [], []
    for r in rows:
        # ignore_pause so the page explains each person on their own
        # merits; the pause is stated once, at the top, where it belongs.
        d = check(conn, s, r["email"], ignore_pause=True)
        (nexts if d else blocked).append((r, d))

    supp = conn.execute(
        "SELECT * FROM suppressions ORDER BY created_at DESC LIMIT 30"
    ).fetchall()
    recent = conn.execute(
        "SELECT * FROM sends ORDER BY sent_at DESC LIMIT 12"
    ).fetchall()

    out: list[str] = [
        "<!doctype html><meta charset='utf-8'>",
        "<meta name='viewport' content='width=device-width,initial-scale=1'>",
        "<title>Selene Labs — outreach</title>",
        f"<style>{CSS}</style>",
        "<header><h1>Selene Labs · Outreach</h1>",
    ]

    # ── The one thing you came to find out ───────────────────────────────
    if s.paused:
        out.append(
            "<p class='state off'>Sending is <b>off</b>.</p>"
            "<p class='sub'>Nothing will go out, whatever the rest of this "
            "page says. Everything below is what <em>would</em> happen once "
            "you turn it on.</p>"
        )
    else:
        out.append(
            f"<p class='state'>Sending is <b>on</b>. "
            f"{sent} sent today, {left} left.</p>"
            "<p class='sub'>Spread out over the day, one at a time.</p>"
        )
    out.append("</header>")

    # ── Who's next ───────────────────────────────────────────────────────
    out.append("<section><h2>Next up</h2>")
    if not nexts:
        out.append(
            "<p class='empty'>Nobody queued. Add people with "
            "<code>selene import leads.csv</code>.</p>"
        )
    else:
        out.append("<ol>")
        for r, _ in nexts[:15]:
            who = r["name"] or r["email"].split("@")[0]
            evidence = r["evidence"] or ""
            out.append(
                f"<li><span class='who'>{_e(who)}"
                f"<small>{_e(r['company'])}"
                + (f" · {_e(r['role'])}" if r["role"] else "")
                + f"</small></span>"
                f"<span class='why'>{_e(evidence) or '<em>no reason recorded</em>'}"
                f"</span>"
                f"<span class='addr'>{_e(r['email'])}</span></li>"
            )
        out.append("</ol>")
        if len(nexts) > 15:
            out.append(f"<p class='empty'>…and {len(nexts) - 15} more.</p>")
    out.append("</section>")

    # ── Who we won't write to ────────────────────────────────────────────
    out.append("<section><h2>Skipping, and why</h2>")
    if not blocked:
        out.append("<p class='empty'>Nobody is being skipped.</p>")
    else:
        out.append("<ul>")
        for r, d in blocked:
            out.append(
                f"<li><span class='who'>{_e(r['company'] or r['email'])}"
                f"<small class='addr'>{_e(r['email'])}</small></span>"
                f"<span class='why'>{_e(d.reason)}</span>"
                f"<span class='tag n'>skipped</span></li>"
            )
        out.append("</ul>")
    out.append("</section>")

    # ── Never again ──────────────────────────────────────────────────────
    out.append("<section><h2>Never contact</h2>")
    if not supp:
        out.append(
            "<p class='empty'>Empty. When somebody replies asking to be left "
            "alone, run <code>selene suppress their@address</code> — nothing "
            "adds to this list on its own.</p>"
        )
    else:
        out.append("<ul>")
        for r in supp:
            out.append(
                f"<li><span class='who addr'>{_e(r['email'])}</span>"
                f"<span class='why'>{_e(r['reason'])}"
                + (f" — {_e(r['note'])}" if r["note"] else "")
                + f"</span><span class='addr'>{_e(r['created_at'][:10])}</span></li>"
            )
        out.append("</ul>")
    out.append("</section>")

    # ── What's gone out ──────────────────────────────────────────────────
    out.append("<section><h2>Already written to</h2>")
    if not recent:
        out.append("<p class='empty'>Nothing sent yet.</p>")
    else:
        out.append("<ul>")
        for r in recent:
            out.append(
                f"<li><span class='who addr'>{_e(r['email'])}</span>"
                f"<span class='why'>{_e(r['subject'])}</span>"
                f"<span class='addr'>{_e(r['sent_at'][:10])}</span></li>"
            )
        out.append("</ul>")
    out.append("</section>")

    stamp = datetime.now(timezone.utc).strftime("%d %b %Y, %H:%M UTC")
    out.append(
        "<footer>"
        f"Snapshot taken {stamp} — this is a file, not a live page. "
        "Run <code>selene report</code> again to refresh.<br>"
        f"Sending as {_e(s.outreach_from or s.gmail_user)}, "
        f"at most {s.daily_send_cap} a day, "
        f"never the same company twice in {s.per_domain_cooldown_days} days.<br>"
        "Bounces arrive as replies in that inbox and spam complaints never "
        "arrive at all, so this list only stays honest if somebody reads "
        "the replies."
        "</footer>"
    )
    return "".join(out)
