"""The database itself refuses anything that breaks the rules, whatever the code does."""

from datetime import date, datetime

import pytest
from conftest import NOW
from sqlalchemy import delete, insert, select, update
from sqlalchemy.exc import IntegrityError, StatementError

from accountable import tables
from accountable.database import read, write


def test_a_deal_needs_an_organization(add):
    with pytest.raises(IntegrityError, match="NOT NULL"):
        add.deal(organization_id=None)
    with pytest.raises(IntegrityError, match="FOREIGN KEY"):
        add.deal(organization_id=999)


def test_links_to_records_that_do_not_exist_are_refused(add):
    with pytest.raises(IntegrityError, match="FOREIGN KEY"):
        add.contact(organization_id=999)
    with pytest.raises(IntegrityError, match="FOREIGN KEY"):
        add.activity(contact_id=999)


def test_an_organization_with_deals_cannot_be_deleted(add):
    organization = add.organization()
    add.deal(organization_id=organization)
    with pytest.raises(IntegrityError, match="FOREIGN KEY"), write() as conn:
        conn.execute(delete(tables.organizations).where(tables.organizations.c.id == organization))


@pytest.mark.parametrize(
    ("table", "column", "values"),
    [
        (tables.deals, "stage", {"name": "A", "organization_id": 1, "value": 1, "probability": 1, "position": 1}),
        (tables.contacts, "status", {"name": "A"}),
        (tables.activities, "type", {"description": "A", "deal_id": 1}),
    ],
)
def test_unknown_stages_statuses_and_types_are_refused(add, table, column, values):
    add.deal()
    values |= {"close_date": date(2027, 1, 1)} if table is tables.deals else {}
    values |= {"happened_at": NOW} if table is tables.activities else {}
    with pytest.raises(StatementError, match="not among the defined enum values"), write() as conn:
        conn.execute(insert(table).values(created_at=NOW, **values, **{column: "unknown"}))


def test_the_database_checks_allowed_values_without_help_from_the_code(add, empty_database):
    import sqlite3

    add.deal()
    connection = sqlite3.connect(empty_database)
    with pytest.raises(sqlite3.IntegrityError, match="deal_stage"):
        connection.execute("UPDATE deals SET stage = 'unknown'")
    connection.close()


def test_an_activity_needs_a_contact_or_a_deal(add):
    with pytest.raises(IntegrityError, match="activity_has_contact_or_deal"):
        add.activity()
    add.activity(contact_id=add.contact())
    add.activity(deal_id=add.deal())


@pytest.mark.parametrize("values", [{"value": -1}, {"value": 1_000_000_000}, {"probability": 101}, {"probability": -1}])
def test_numbers_out_of_range_are_refused(add, values):
    with pytest.raises(IntegrityError, match="in_range"):
        add.deal(**values)


def test_a_name_of_only_spaces_is_refused(add):
    with pytest.raises(IntegrityError, match="has_name"):
        add.organization("   ")


@pytest.mark.parametrize("kind", ["organization", "contact", "deal"])
def test_the_number_of_a_deleted_record_is_not_used_again(add, kind):
    table = tables.metadata.tables[f"{kind}s"]
    first = getattr(add, kind)()
    with write() as conn:
        conn.execute(delete(table).where(table.c.id == first))
    assert getattr(add, kind)() > first


def test_times_keep_their_time_zone(add):
    happened = datetime.fromisoformat("2026-12-14T17:05:00-08:00")
    add.activity(contact_id=add.contact(), happened_at=happened)
    with read() as conn:
        stored = conn.execute(select(tables.activities.c.happened_at)).scalar_one()
    assert stored == happened
    assert stored.isoformat() == "2026-12-15T01:05:00+00:00"


def test_a_time_without_a_time_zone_is_refused(add):
    contact = add.contact()
    with pytest.raises(StatementError, match="needs a time zone"), write() as conn:
        conn.execute(
            update(tables.contacts).where(tables.contacts.c.id == contact).values(created_at=datetime(2026, 1, 1))
        )
