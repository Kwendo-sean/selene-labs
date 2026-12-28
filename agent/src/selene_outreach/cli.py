"""Command line. `selene <command>`, or `python -m selene_outreach.cli`."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from . import db
from .campaign import run
from .config import ConfigError, load
from .guardrails import check
from .prospects import load_csv
from .report import render as render_report
from .sender import SendError, build as build_sender


def _settings():
    try:
        return load()
    except ConfigError as exc:
        print(f"config error: {exc}", file=sys.stderr)
        raise SystemExit(2)


def cmd_import(args) -> int:
    s = _settings()
    with db.session(s.db_path) as conn:
        added, skipped = load_csv(conn, Path(args.path), args.source)
    print(f"added {added}, skipped {skipped} (already present)")
    return 0


def cmd_send(args) -> int:
    s = _settings()
    # A dry run prints messages and sends nothing, so demanding a sending
    # credential for it would block the one command you want to run
    # before you have set anything up.
    if args.dry_run:
        sender = None
    else:
        try:
            sender = build_sender(
                gmail_user=s.gmail_user, gmail_app_password=s.gmail_app_password
            )
        except SendError as exc:
            print(f"cannot send: {exc}", file=sys.stderr)
            return 2
    with db.session(s.db_path) as conn:
        report = run(
            conn,
            s,
            sender,
            limit=args.limit,
            dry_run=args.dry_run,
            sleep=not args.no_sleep,
        )
    if sender is not None:
        sender.close()
    print(f"provider: {sender.name if sender else 'dry run — nothing sent'}")
    print(report.summary())
    return 0


def cmd_suppress(args) -> int:
    s = _settings()
    with db.session(s.db_path) as conn:
        for email in args.emails:
            db.suppress(conn, email, "manual", args.note or "")
            print(f"suppressed {email}")
    return 0


def cmd_check(args) -> int:
    s = _settings()
    if s.paused:
        # Said once, up front. Repeating it per address would bury the
        # address-specific reasons, which are the only thing this command
        # is for.
        print("OUTREACH_PAUSED is set — nothing would actually send.")
        print("Showing what each address would do once it is unpaused.\n")
    with db.session(s.db_path) as conn:
        for email in args.emails:
            d = check(conn, s, email, ignore_pause=True)
            verdict = "ALLOW" if d else "BLOCK"
            print(f"{verdict}  {email}" + ("" if d else f"  — {d.reason}"))
    return 0


def cmd_stats(args) -> int:
    s = _settings()
    with db.session(s.db_path) as conn:
        complaints, total = db.complaint_rate(conn)
        rate = (complaints / total) if total else 0.0
        counts = {
            r["status"]: r["n"]
            for r in conn.execute(
                "SELECT status, COUNT(*) AS n FROM prospects GROUP BY status"
            )
        }
        supp = conn.execute("SELECT COUNT(*) AS n FROM suppressions").fetchone()["n"]

        print(f"sending as:        {s.outreach_from or s.gmail_user}")
        print(f"via:               gmail smtp ({s.gmail_user})")
        print(f"paused:            {s.paused}")
        print(f"sent today:        {db.sends_today(conn)} / {s.daily_send_cap}")
        print(f"prospects:         {counts or '{}'}")
        print(f"suppressed:        {supp}")
        print(
            f"complaints (30d):  {complaints}/{total}"
            + (f" = {rate:.3%}" if total else "")
            + f"   threshold {s.complaint_rate_threshold:.3%}"
            + (
                "  [below min sample, kill switch inactive]"
                if total < s.complaint_rate_min_sample
                else ""
            )
        )
        if total < s.complaint_rate_min_sample:
            print(
                "\nNote: sending over SMTP means bounces arrive as replies in "
                f"{s.gmail_user} and complaints never arrive at all. The "
                "suppression list only grows when a human runs "
                "`selene suppress`."
            )
    return 0


def cmd_report(args) -> int:
    s = _settings()
    out = Path(args.out)
    with db.session(s.db_path) as conn:
        out.write_text(render_report(conn, s), encoding="utf-8")
    print(f"wrote {out.resolve()}")
    if not args.no_open:
        import webbrowser

        webbrowser.open(out.resolve().as_uri())
    return 0


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog="selene", description="Selene Labs outreach")
    sub = p.add_subparsers(dest="cmd", required=True)

    pi = sub.add_parser("import", help="import prospects from a CSV")
    pi.add_argument("path")
    pi.add_argument("--source", default=None)
    pi.set_defaults(fn=cmd_import)

    ps = sub.add_parser("send", help="run the send loop")
    ps.add_argument("--limit", type=int, default=None)
    ps.add_argument("--dry-run", action="store_true", help="print, send nothing")
    ps.add_argument("--no-sleep", action="store_true", help="skip pacing (tests only)")
    ps.set_defaults(fn=cmd_send)

    px = sub.add_parser("suppress", help="never contact these addresses")
    px.add_argument("emails", nargs="+")
    px.add_argument("--note", default="")
    px.set_defaults(fn=cmd_suppress)

    pc = sub.add_parser("check", help="explain whether an address would be mailed")
    pc.add_argument("emails", nargs="+")
    pc.set_defaults(fn=cmd_check)

    pr = sub.add_parser("report", help="write an HTML page and open it")
    pr.add_argument("--out", default="report.html")
    pr.add_argument("--no-open", action="store_true")
    pr.set_defaults(fn=cmd_report)

    pt = sub.add_parser("stats", help="current state, in the terminal")
    pt.set_defaults(fn=cmd_stats)

    args = p.parse_args(argv)
    return int(args.fn(args))


if __name__ == "__main__":
    raise SystemExit(main())
