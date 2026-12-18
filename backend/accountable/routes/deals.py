from datetime import datetime
from typing import Any

from fastapi import APIRouter
from sqlalchemy import Connection, delete, func, insert, select, update

from accountable import rules, timeline
from accountable.database import read, write
from accountable.routes.common import Invalid, Now, Refused, check_links, count, find, only_one
from accountable.schemas import DealChange, Move, NewDeal
from accountable.tables import activities, contacts, deals, organizations, stage_changes

router = APIRouter(prefix="/deals")


def deal_records(conn: Connection, *where) -> list[dict[str, Any]]:
    """Deals in the order of their cards, so the pipeline only has to split them by stage."""
    records = (
        select(deals, organizations.c.name.label("organization_name"), contacts.c.name.label("contact_name"))
        .join(organizations, deals.c.organization_id == organizations.c.id)
        .outerjoin(contacts, deals.c.contact_id == contacts.c.id)
        .where(*where)
        .order_by(deals.c.position, deals.c.id)
    )
    return [
        {
            "id": row.id,
            "name": row.name,
            "organization": timeline.link(row.organization_id, row.organization_name),
            "contact": timeline.link(row.contact_id, row.contact_name),
            "stage": row.stage,
            "value": row.value,
            "probability": row.probability,
            "close_date": row.close_date,
        }
        for row in conn.execute(records)
    ]


def deal_record(conn: Connection, deal_id: int) -> dict[str, Any]:
    return only_one(deal_records(conn, deals.c.id == deal_id), deals)


def _top_of(conn: Connection, stage: str) -> int:
    lowest = conn.execute(select(func.min(deals.c.position)).where(deals.c.stage == stage)).scalar_one()
    return 0 if lowest is None else lowest - 1


def _bottom_of(conn: Connection, stage: str) -> int:
    highest = conn.execute(select(func.max(deals.c.position)).where(deals.c.stage == stage)).scalar_one()
    return 0 if highest is None else highest + 1


def _make_room_above(conn: Connection, stage: str, before_id: int) -> int:
    """The place just above a card. That card and every one below it move down by one."""
    place = conn.execute(
        select(deals.c.position).where(deals.c.id == before_id, deals.c.stage == stage)
    ).scalar_one_or_none()
    if place is None:
        raise Refused("The pipeline changed while you were moving this deal. Try again.")
    conn.execute(
        update(deals).where(deals.c.stage == stage, deals.c.position >= place).values(position=deals.c.position + 1)
    )
    return place


def _check(deal: dict[str, Any], now: datetime) -> None:
    if problems := rules.closed_deal_problems(deal, now.date()):
        raise Invalid(problems)


def _record_stage_change(conn: Connection, before: dict[str, Any], stage: str, now: datetime) -> None:
    conn.execute(
        insert(stage_changes).values(deal_id=before["id"], from_stage=before["stage"], to_stage=stage, changed_at=now)
    )


def _only_its_own(deal_id: int) -> tuple:
    """Activities linked to the deal and to no contact, which go when the deal does."""
    return activities.c.deal_id == deal_id, activities.c.contact_id.is_(None)


@router.get("")
def list_deals():
    with read() as conn:
        return deal_records(conn)


@router.post("", status_code=201)
def add_deal(new: NewDeal, now: Now):
    with write() as conn:
        values = new.model_dump()
        if new.probability is None:
            values["probability"] = rules.USUAL_PROBABILITY[new.stage]
        _check(values, now)
        check_links(conn, values, organization_id=organizations, contact_id=contacts)
        added = conn.execute(insert(deals).values(created_at=now, position=_top_of(conn, new.stage), **values))
        return deal_record(conn, added.inserted_primary_key.id)


@router.get("/{deal_id}")
def open_deal(deal_id: int):
    with read() as conn:
        return {**deal_record(conn, deal_id), "timeline": timeline.for_deal(conn, deal_id)}


@router.patch("/{deal_id}")
def edit_deal(deal_id: int, change: DealChange, now: Now):
    with write() as conn:
        before = find(conn, deals, deal_id)
        given = change.given()
        automatic = rules.change_stage(before, given.get("stage", before["stage"]), now.date())
        # What was typed wins over what the new stage brings.
        changes = {**automatic, **given}
        _check({**before, **changes}, now)
        check_links(conn, given, organization_id=organizations, contact_id=contacts)
        if automatic:
            changes["position"] = _top_of(conn, changes["stage"])
            _record_stage_change(conn, before, changes["stage"], now)
        if changes:
            conn.execute(update(deals).where(deals.c.id == deal_id).values(changes))
        return deal_record(conn, deal_id)


@router.post("/{deal_id}/move")
def move_deal(deal_id: int, move: Move, now: Now):
    with write() as conn:
        before = find(conn, deals, deal_id)
        changes = rules.change_stage(before, move.stage, now.date())
        if changes:
            _record_stage_change(conn, before, move.stage, now)
        if move.before_id is None:
            changes["position"] = _bottom_of(conn, move.stage)
        else:
            changes["position"] = _make_room_above(conn, move.stage, move.before_id)
        conn.execute(update(deals).where(deals.c.id == deal_id).values(changes))
        return deal_record(conn, deal_id)


@router.get("/{deal_id}/delete-preview")
def preview_deleting_deal(deal_id: int):
    with read() as conn:
        return {
            "name": find(conn, deals, deal_id)["name"],
            "stage_changes": count(conn, stage_changes, stage_changes.c.deal_id == deal_id),
            "activities_deleted": count(conn, activities, *_only_its_own(deal_id)),
            "activities_kept": count(
                conn, activities, activities.c.deal_id == deal_id, activities.c.contact_id.is_not(None)
            ),
        }


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int) -> None:
    with write() as conn:
        find(conn, deals, deal_id)
        conn.execute(delete(activities).where(*_only_its_own(deal_id)))
        # The database deletes its stage changes, and takes it off the other activities.
        conn.execute(delete(deals).where(deals.c.id == deal_id))
