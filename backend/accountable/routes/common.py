"""What all the routes share."""

from datetime import datetime
from typing import Annotated, Any

from fastapi import Depends
from sqlalchemy import Connection, Table, func, insert, select

from accountable.tables import activities, contacts, deals, organizations

# What each kind of record is called in a message.
RECORD_NAMES = {organizations: "organization", contacts: "contact", deals: "deal", activities: "activity"}


class NotFound(Exception):
    def __init__(self, table: Table) -> None:
        self.message = f"This {RECORD_NAMES[table]} no longer exists."


class Invalid(Exception):
    """Something the rules don't allow, with a message for each field."""

    def __init__(self, errors: dict[str, str]) -> None:
        self.errors = errors


class Refused(Exception):
    """Something that can't be done because of how things are now."""

    def __init__(self, message: str, **details: Any) -> None:
        self.content = {"message": message, **details}


def current_time() -> datetime:
    return datetime.now().astimezone()


# Routes take the time as an argument, so that tests can choose it.
Now = Annotated[datetime, Depends(current_time)]


def find(conn: Connection, table: Table, record_id: int) -> dict[str, Any]:
    row = conn.execute(select(table).where(table.c.id == record_id)).mappings().one_or_none()
    if row is None:
        raise NotFound(table)
    return dict(row)


def add(conn: Connection, table: Table, values: dict[str, Any]) -> int:
    """Adds a record and returns its id."""
    return conn.execute(insert(table).values(values).returning(table.c.id)).scalar_one()


def only_one(records: list[dict[str, Any]], table: Table) -> dict[str, Any]:
    if not records:
        raise NotFound(table)
    return records[0]


def count(conn: Connection, table: Table, *where) -> int:
    return conn.execute(select(func.count()).select_from(table).where(*where)).scalar_one()


def check_links(conn: Connection, values: dict[str, Any], **links: Table) -> None:
    """Makes sure that each linked record still exists."""
    errors = {}
    for field, table in links.items():
        linked = values.get(field)
        if linked is not None and not count(conn, table, table.c.id == linked):
            errors[field] = f"This {RECORD_NAMES[table]} no longer exists. Choose another."
    if errors:
        raise Invalid(errors)
