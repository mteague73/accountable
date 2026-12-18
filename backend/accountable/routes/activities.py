from datetime import datetime
from typing import Any

from fastapi import APIRouter
from sqlalchemy import Connection, delete, insert, update

from accountable import timeline
from accountable.database import write
from accountable.routes.common import Invalid, Now, check_links, find
from accountable.schemas import ActivityChange, NewActivity
from accountable.tables import activities, contacts, deals

router = APIRouter(prefix="/activities")


def _check(conn: Connection, activity: dict[str, Any], now: datetime) -> None:
    errors = {}
    if activity["contact_id"] is None and activity["deal_id"] is None:
        errors["contact_id"] = "Choose a contact, a deal or both."
    if activity["happened_at"] > now:
        errors["happened_at"] = "This can't be in the future."
    if errors:
        raise Invalid(errors)
    check_links(conn, activity, contact_id=contacts, deal_id=deals)


def _tidy(activity: dict[str, Any]) -> dict[str, Any]:
    """Only a follow-up can be done, so without a date there's nothing to mark."""
    return {**activity, "follow_up_done": activity["follow_up_done"] and activity["follow_up_date"] is not None}


@router.post("", status_code=201)
def log_activity(new: NewActivity, now: Now):
    with write() as conn:
        values = _tidy(new.model_dump())
        _check(conn, values, now)
        added = conn.execute(insert(activities).values(created_at=now, **values))
        return timeline.activity(conn, added.inserted_primary_key.id)


@router.patch("/{activity_id}")
def edit_activity(activity_id: int, change: ActivityChange, now: Now):
    with write() as conn:
        values = _tidy({**find(conn, activities, activity_id), **change.given()})
        _check(conn, values, now)
        conn.execute(update(activities).where(activities.c.id == activity_id).values(values))
        return timeline.activity(conn, activity_id)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int) -> None:
    with write() as conn:
        find(conn, activities, activity_id)
        conn.execute(delete(activities).where(activities.c.id == activity_id))
