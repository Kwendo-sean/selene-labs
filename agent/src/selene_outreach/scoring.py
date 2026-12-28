"""How well a prospect matches what Selene Labs actually builds.

The ICP is a plain config, not code, because it is the thing most likely to
change and least likely to need a deploy. Edit ICP below.

Scoring exists to order the queue, not to decide truth. A prospect scoring
0.9 is contacted before one scoring 0.4; neither is contacted if the
guardrails say no. Keeping the two separate matters — a scorer that could
also authorise a send would eventually be tuned into one that does.
"""

from __future__ import annotations

from dataclasses import dataclass, field


@dataclass
class ICP:
    """Who is worth writing to. Weights are relative, not percentages."""

    # Sectors we have shipped in, so the claim is demonstrable.
    sectors: dict[str, float] = field(
        default_factory=lambda: {
            "water": 1.0,
            "utility": 0.9,
            "agriculture": 1.0,
            "cooperative": 0.9,
            "sacco": 0.8,
            "logistics": 0.7,
            "education": 0.9,
            "university": 0.9,
            "security": 0.6,
            "surveillance": 0.6,
            "events": 0.5,
            "hospitality": 0.4,
        }
    )
    # Someone who can say yes without a committee.
    roles: dict[str, float] = field(
        default_factory=lambda: {
            "founder": 1.0,
            "ceo": 1.0,
            "cto": 1.0,
            "managing director": 0.9,
            "director": 0.7,
            "head of": 0.7,
            "operations": 0.6,
            "manager": 0.4,
        }
    )
    # Where we can work face to face, which is most of why clients pick us.
    countries: dict[str, float] = field(
        default_factory=lambda: {
            "kenya": 1.0,
            "uganda": 0.7,
            "tanzania": 0.7,
            "rwanda": 0.6,
            "nigeria": 0.5,
        }
    )
    # A hard no, whatever else matches.
    exclude_terms: tuple[str, ...] = (
        "recruitment",
        "staffing",
        "seo agency",
        "link building",
        "crypto",
        "forex",
        "mlm",
    )


ICP = ICP()


def _best(haystack: str, table: dict[str, float]) -> float:
    hay = haystack.lower()
    return max((w for term, w in table.items() if term in hay), default=0.0)


@dataclass
class Scored:
    score: float
    why: str


def score(
    *,
    company: str | None = None,
    role: str | None = None,
    country: str | None = None,
    blurb: str | None = None,
    icp: ICP = ICP,
) -> Scored:
    """Return a 0–1 score and a one-line justification.

    The justification is not decoration. Auto-send means nobody reads each
    message before it goes, so the reason a stranger was contacted has to be
    reconstructable afterwards — for us, and for them if they ask.
    """
    text = " ".join(filter(None, [company, role, country, blurb]))
    low = text.lower()

    for term in icp.exclude_terms:
        if term in low:
            return Scored(0.0, f"excluded: matched {term!r}")

    sector = _best(text, icp.sectors)
    seniority = _best(role or "", icp.roles)
    geography = _best(country or "", icp.countries)

    # Sector dominates: we win work by having shipped the same problem
    # before, not by reaching a senior person in an unrelated field.
    raw = 0.55 * sector + 0.25 * seniority + 0.20 * geography
    raw = round(min(1.0, raw), 3)

    parts = []
    if sector:
        parts.append(f"sector {sector:.1f}")
    if seniority:
        parts.append(f"role {seniority:.1f}")
    if geography:
        parts.append(f"geo {geography:.1f}")
    why = ", ".join(parts) if parts else "no ICP signal matched"

    return Scored(raw, why)
