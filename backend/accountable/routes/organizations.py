from typing import Any

from fastapi import APIRouter
from sqlalchemy import Connection, delete, func, insert, select, update

from accountable import timeline
from accountable.database import read, write
from accountable.routes.common import Now, Refused, count, find, only_one
from accountable.routes.contacts import contact_records
from accountable.routes.deals import deal_records
from accountable.rules import OPEN_STAGES
from accountable.schemas import NewOrganization, OrganizationChange
from accountable.tables import contacts, deals, organizations

router = APIRouter(prefix="/organizations")


def organization_records(conn: Connection, *where) -> list[dict[str, Any]]:
    contact_count = select(func.count()).where(contacts.c.organization_id == organizations.c.id).scalar_subquery()
    deal_count = select(func.count()).where(deals.c.organization_id == organizations.c.id).scalar_subquery()
    open_pipeline = (
        select(func.coalesce(func.sum(deals.c.value), 0))
        .where(deals.c.organization_id == organizations.c.id, deals.c.stage.in_(OPEN_STAGES))
        .scalar_subquery()
    )
    records = (
        select(
            *(organizations.c[name] for name in ("id", "name", "website", "industry", "notes")),
            contact_count.label("contact_count"),
            deal_count.label("deal_count"),
            open_pipeline.label("open_pipeline"),
        )
        .where(*where)
        .order_by(organizations.c.name, organizations.c.id)
    )
    return [dict(row) for row in conn.execute(records).mappings()]


def organization_record(conn: Connection, organization_id: int) -> dict[str, Any]:
    return only_one(organization_records(conn, organizations.c.id == organization_id), organizations)


def _deal_links(conn: Connection, organization_id: int) -> list[dict[str, Any] | None]:
    its_deals = (
        select(deals.c.id, deals.c.name).where(deals.c.organization_id == organization_id).order_by(deals.c.name)
    )
    return [timeline.link(row.id, row.name) for row in conn.execute(its_deals)]


@router.get("")
def list_organizations():
    with read() as conn:
        return organization_records(conn)


@router.post("", status_code=201)
def add_organization(new: NewOrganization, now: Now):
    with write() as conn:
        added = conn.execute(insert(organizations).values(created_at=now, **new.model_dump()))
        return organization_record(conn, added.inserted_primary_key.id)


@router.get("/{organization_id}")
def open_organization(organization_id: int):
    with read() as conn:
        return {
            **organization_record(conn, organization_id),
            "contacts": contact_records(conn, contacts.c.organization_id == organization_id),
            "deals": deal_records(conn, deals.c.organization_id == organization_id),
            "timeline": timeline.for_organization(conn, organization_id),
        }


@router.patch("/{organization_id}")
def edit_organization(organization_id: int, change: OrganizationChange):
    with write() as conn:
        find(conn, organizations, organization_id)
        if given := change.given():
            conn.execute(update(organizations).where(organizations.c.id == organization_id).values(given))
        return organization_record(conn, organization_id)


@router.get("/{organization_id}/delete-preview")
def preview_deleting_organization(organization_id: int):
    with read() as conn:
        return {
            "name": find(conn, organizations, organization_id)["name"],
            "contacts": count(conn, contacts, contacts.c.organization_id == organization_id),
            "deals": _deal_links(conn, organization_id),
        }


@router.delete("/{organization_id}", status_code=204)
def delete_organization(organization_id: int) -> None:
    with write() as conn:
        name = find(conn, organizations, organization_id)["name"]
        if its_deals := _deal_links(conn, organization_id):
            raise Refused(f"{name} still has deals. Move or delete them first.", deals=its_deals)
        # The database takes its contacts off it, and keeps them.
        conn.execute(delete(organizations).where(organizations.c.id == organization_id))
