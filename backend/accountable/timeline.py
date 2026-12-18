"""What has happened, and what needs doing: the timelines, recent activity and follow-ups."""

from datetime import date
from typing import Any

from sqlalchemy import ColumnElement, Connection, Select, or_, select, true

from accountable.rules import is_overdue, last_upcoming_day
from accountable.tables import activities, contacts, deals, stage_changes

Entry = dict[str, Any]

RECENT_ENTRIES = 10


def link(record_id: int | None, name: str | None) -> dict[str, Any] | None:
    """A linked record, with what's needed to show it as a link."""
    return None if record_id is None else {"id": record_id, "name": name}


def _activities() -> Select:
    return (
        select(activities, contacts.c.name.label("contact_name"), deals.c.name.label("deal_name"))
        .select_from(activities)
        .outerjoin(contacts, activities.c.contact_id == contacts.c.id)
        .outerjoin(deals, activities.c.deal_id == deals.c.id)
    )


def _activity_entry(row) -> Entry:
    return {
        "kind": "activity",
        "id": row.id,
        "type": row.type,
        "description": row.description,
        "happened_at": row.happened_at,
        "contact": link(row.contact_id, row.contact_name),
        "deal": link(row.deal_id, row.deal_name),
        "follow_up_date": row.follow_up_date,
        "follow_up_done": row.follow_up_done,
    }


def _stage_change_entry(row) -> Entry:
    return {
        "kind": "stage_change",
        "id": row.id,
        "from_stage": row.from_stage,
        "to_stage": row.to_stage,
        "happened_at": row.changed_at,
        "deal": link(row.deal_id, row.deal_name),
    }


def _newest_first(entries: list[Entry]) -> list[Entry]:
    return sorted(entries, key=lambda entry: (entry["happened_at"], entry["kind"], entry["id"]), reverse=True)


def _activity_entries(conn: Connection, where: ColumnElement[bool], limit: int | None = None) -> list[Entry]:
    newest = (activities.c.happened_at.desc(), activities.c.id.desc())
    return [_activity_entry(row) for row in conn.execute(_activities().where(where).order_by(*newest).limit(limit))]


def _stage_change_entries(conn: Connection, where: ColumnElement[bool], limit: int | None = None) -> list[Entry]:
    changes = (
        select(stage_changes, deals.c.name.label("deal_name"))
        .join(deals, stage_changes.c.deal_id == deals.c.id)
        .where(where)
        .order_by(stage_changes.c.changed_at.desc(), stage_changes.c.id.desc())
        .limit(limit)
    )
    return [_stage_change_entry(row) for row in conn.execute(changes)]


def activity(conn: Connection, activity_id: int) -> Entry:
    return _activity_entry(conn.execute(_activities().where(activities.c.id == activity_id)).one())


def for_contact(conn: Connection, contact_id: int) -> list[Entry]:
    return _newest_first(_activity_entries(conn, activities.c.contact_id == contact_id))


def for_deal(conn: Connection, deal_id: int) -> list[Entry]:
    return _newest_first(
        _activity_entries(conn, activities.c.deal_id == deal_id)
        + _stage_change_entries(conn, stage_changes.c.deal_id == deal_id)
    )


def for_organization(conn: Connection, organization_id: int) -> list[Entry]:
    """Everything with its contacts or its deals. An activity linked to both is only there once."""
    linked = or_(contacts.c.organization_id == organization_id, deals.c.organization_id == organization_id)
    return _newest_first(
        _activity_entries(conn, linked) + _stage_change_entries(conn, deals.c.organization_id == organization_id)
    )


def recent(conn: Connection) -> list[Entry]:
    newest = _activity_entries(conn, true(), RECENT_ENTRIES) + _stage_change_entries(conn, true(), RECENT_ENTRIES)
    return _newest_first(newest)[:RECENT_ENTRIES]


def follow_ups(conn: Connection, today: date) -> dict[str, list[Entry]]:
    """What's still to do and is overdue or due in the next 7 days, soonest first."""
    to_do = (
        _activities()
        .where(activities.c.follow_up_done.is_(False), activities.c.follow_up_date <= last_upcoming_day(today))
        .order_by(activities.c.follow_up_date, activities.c.id)
    )
    entries = [_activity_entry(row) for row in conn.execute(to_do)]
    return {
        "overdue": [entry for entry in entries if is_overdue(entry["follow_up_date"], today)],
        "upcoming": [entry for entry in entries if not is_overdue(entry["follow_up_date"], today)],
    }
