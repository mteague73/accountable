from typing import Any

from fastapi import APIRouter
from sqlalchemy import Connection, select

from accountable import figures, timeline
from accountable.database import read
from accountable.routes.common import Now
from accountable.rules import OPEN_STAGES
from accountable.tables import deals, stage_changes

router = APIRouter(prefix="/dashboard")


def _every_deal(conn: Connection) -> list[dict[str, Any]]:
    """What the figures need. For a lost deal, its latest move came from the stage it was lost at."""
    moved_from = (
        select(stage_changes.c.from_stage)
        .where(stage_changes.c.deal_id == deals.c.id)
        .order_by(stage_changes.c.id.desc())
        .limit(1)
        .scalar_subquery()
    )
    rows = conn.execute(
        select(deals.c.stage, deals.c.value, deals.c.probability, deals.c.close_date, moved_from.label("lost_from"))
    )
    return [dict(row) for row in rows.mappings()]


@router.get("")
def open_dashboard(now: Now):
    today = now.date()
    with read() as conn:
        every_deal = _every_deal(conn)
        by_stage = figures.stage_totals(every_deal)
        return {
            "today": today,
            "late_deals": figures.late_count(every_deal, today),
            "months": figures.won_by_month(every_deal, today),
            "open": figures.open_totals(every_deal),
            "stages": [{"stage": stage, **by_stage[stage]} for stage in OPEN_STAGES],
            "funnel": figures.funnel(every_deal),
            "follow_ups": timeline.follow_ups(conn, today),
            "recent": timeline.recent(conn),
        }
