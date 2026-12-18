"""Every figure on the dashboard, worked out from a list of deals. Nothing here uses the database.

The pipeline works out some of the same figures in the browser, in `frontend/src/lib/figures.ts`.
Both are tested with the cases in `fixtures/figures.json`.
"""

from collections.abc import Iterable, Mapping, Sequence
from datetime import date
from typing import Any

from accountable.rules import OPEN_STAGES, STAGES, is_late

Deal = Mapping[str, Any]

FUNNEL_STAGES = (*OPEN_STAGES, "won")
MONTHS_SHOWN = 12


def rounded_division(top: int, bottom: int) -> int:
    """Divides, rounding halves up. Python's own round() sends 0.5 to 0 and 1.5 to 2."""
    return (2 * top + bottom) // (2 * bottom)


def totals(deals: Iterable[Deal]) -> dict[str, int]:
    """How many deals, their total value and their expected revenue."""
    count = value = weighted = 0
    for deal in deals:
        count += 1
        value += deal["value"]
        weighted += deal["value"] * deal["probability"]
    return {"count": count, "value": value, "expected": rounded_division(weighted, 100)}


def open_totals(deals: Sequence[Deal]) -> dict[str, int]:
    return totals(deal for deal in deals if deal["stage"] in OPEN_STAGES)


def stage_totals(deals: Sequence[Deal]) -> dict[str, dict[str, int]]:
    return {stage: totals(deal for deal in deals if deal["stage"] == stage) for stage in STAGES}


def last_months(today: date, count: int = MONTHS_SHOWN) -> list[str]:
    """The months up to and including this one, such as "2026-12", oldest first."""
    this_month = today.year * 12 + today.month - 1
    return [f"{month // 12}-{month % 12 + 1:02}" for month in range(this_month - count + 1, this_month + 1)]


def won_by_month(deals: Sequence[Deal], today: date) -> list[dict[str, Any]]:
    """Revenue and deals won in each of the last 12 months. Months with nothing won are zero."""
    months: dict[str, dict[str, Any]] = {
        month: {"month": month, "revenue": 0, "count": 0} for month in last_months(today)
    }
    for deal in deals:
        month = months.get(f"{deal['close_date']:%Y-%m}")
        if deal["stage"] == "won" and month:
            month["revenue"] += deal["value"]
            month["count"] += 1
    return list(months.values())


def furthest_stage(deal: Deal) -> str:
    """The last funnel stage a deal counts at. `lost_from` is the stage it was in when it was lost."""
    if deal["stage"] != "lost":
        return deal["stage"]
    lost_from = deal.get("lost_from")
    if lost_from == "won":
        return "negotiation"
    return lost_from or "new"


def funnel(deals: Sequence[Deal]) -> list[dict[str, Any]]:
    """The value that reached each stage, and its percentage of the first stage."""
    reached = dict.fromkeys(FUNNEL_STAGES, 0)
    for deal in deals:
        for stage in FUNNEL_STAGES[: FUNNEL_STAGES.index(furthest_stage(deal)) + 1]:
            reached[stage] += deal["value"]
    first = reached[FUNNEL_STAGES[0]]
    return [
        {"stage": stage, "value": value, "percent": rounded_division(value * 100, first) if first else 0}
        for stage, value in reached.items()
    ]


def late_count(deals: Sequence[Deal], today: date) -> int:
    return sum(is_late(deal["stage"], deal["close_date"], today) for deal in deals)
