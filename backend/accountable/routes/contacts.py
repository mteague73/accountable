from typing import Any

from fastapi import APIRouter
from sqlalchemy import Connection, delete, insert, select, update

from accountable import timeline
from accountable.database import read, write
from accountable.routes.common import Now, check_links, count, find, only_one
from accountable.routes.deals import deal_records
from accountable.schemas import ContactChange, NewContact
from accountable.tables import activities, contacts, deals, organizations

router = APIRouter(prefix="/contacts")


def contact_records(conn: Connection, *where) -> list[dict[str, Any]]:
    records = (
        select(contacts, organizations.c.name.label("organization_name"))
        .outerjoin(organizations, contacts.c.organization_id == organizations.c.id)
        .where(*where)
        .order_by(contacts.c.name, contacts.c.id)
    )
    return [
        {
            "id": row.id,
            "name": row.name,
            "email": row.email,
            "phone": row.phone,
            "job_title": row.job_title,
            "status": row.status,
            "organization": timeline.link(row.organization_id, row.organization_name),
        }
        for row in conn.execute(records)
    ]


def contact_record(conn: Connection, contact_id: int) -> dict[str, Any]:
    return only_one(contact_records(conn, contacts.c.id == contact_id), contacts)


def _only_theirs(contact_id: int) -> tuple:
    """Activities linked to the contact and to no deal, which go when the contact does."""
    return activities.c.contact_id == contact_id, activities.c.deal_id.is_(None)


@router.get("")
def list_contacts():
    with read() as conn:
        return contact_records(conn)


@router.post("", status_code=201)
def add_contact(new: NewContact, now: Now):
    with write() as conn:
        values = new.model_dump()
        check_links(conn, values, organization_id=organizations)
        added = conn.execute(insert(contacts).values(created_at=now, **values))
        return contact_record(conn, added.inserted_primary_key.id)


@router.get("/{contact_id}")
def open_contact(contact_id: int):
    with read() as conn:
        return {
            **contact_record(conn, contact_id),
            "deals": deal_records(conn, deals.c.contact_id == contact_id),
            "timeline": timeline.for_contact(conn, contact_id),
        }


@router.patch("/{contact_id}")
def edit_contact(contact_id: int, change: ContactChange):
    with write() as conn:
        find(conn, contacts, contact_id)
        if given := change.given():
            check_links(conn, given, organization_id=organizations)
            conn.execute(update(contacts).where(contacts.c.id == contact_id).values(given))
        return contact_record(conn, contact_id)


@router.get("/{contact_id}/delete-preview")
def preview_deleting_contact(contact_id: int):
    with read() as conn:
        return {
            "name": find(conn, contacts, contact_id)["name"],
            "deals": count(conn, deals, deals.c.contact_id == contact_id),
            "activities_deleted": count(conn, activities, *_only_theirs(contact_id)),
            "activities_kept": count(
                conn, activities, activities.c.contact_id == contact_id, activities.c.deal_id.is_not(None)
            ),
        }


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int) -> None:
    with write() as conn:
        find(conn, contacts, contact_id)
        conn.execute(delete(activities).where(*_only_theirs(contact_id)))
        # The database takes them off their deals and the other activities, and keeps those.
        conn.execute(delete(contacts).where(contacts.c.id == contact_id))
