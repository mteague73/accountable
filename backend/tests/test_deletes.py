"""Every row of the spec's Deleting table. Each preview has to match what the delete then does."""

from datetime import date

import pytest
from sqlalchemy import event, func, select

from accountable.database import engine_for, read
from accountable.tables import activities, contacts, deals, stage_changes


def ids(table) -> set[int]:
    with read() as conn:
        return set(conn.execute(select(table.c.id)).scalars())


def how_many(table) -> int:
    with read() as conn:
        return conn.execute(select(func.count()).select_from(table)).scalar_one()


def test_an_organization_without_deals_leaves_its_contacts(api, add):
    organization = add.organization("Vantor Energy")
    contact = add.contact(organization_id=organization)
    activity = add.activity(contact_id=contact)
    elsewhere = add.contact(organization_id=add.organization("Other"))

    preview = api.get(f"/organizations/{organization}/delete-preview").json()
    assert preview == {"name": "Vantor Energy", "contacts": 1, "deals": []}
    assert api.delete(f"/organizations/{organization}").status_code == 204

    assert api.get(f"/organizations/{organization}").status_code == 404
    assert api.get(f"/contacts/{contact}").json()["organization"] is None
    assert api.get(f"/contacts/{elsewhere}").json()["organization"]["name"] == "Other"
    assert ids(activities) == {activity}


def test_an_organization_with_deals_is_refused_and_they_are_listed(api, add):
    organization = add.organization("Vantor Energy")
    contact = add.contact(organization_id=organization)
    second = add.deal("Meter reading app", organization_id=organization, stage="won")
    first = add.deal("Field crew phones", organization_id=organization)
    its_deals = [{"id": first, "name": "Field crew phones"}, {"id": second, "name": "Meter reading app"}]

    assert api.get(f"/organizations/{organization}/delete-preview").json()["deals"] == its_deals
    reply = api.delete(f"/organizations/{organization}")
    assert reply.status_code == 409
    assert reply.json() == {"message": "Vantor Energy still has deals. Move or delete them first.", "deals": its_deals}

    opened = api.get(f"/organizations/{organization}").json()
    assert (len(opened["deals"]), len(opened["contacts"])) == (2, 1)
    assert api.get(f"/contacts/{contact}").json()["organization"]["id"] == organization


def test_once_its_deals_are_moved_an_organization_can_be_deleted(api, add):
    organization, other = add.organization(), add.organization()
    deal = add.deal(organization_id=organization)
    api.patch(f"/deals/{deal}", json={"organization_id": other})
    assert api.delete(f"/organizations/{organization}").status_code == 204


def test_a_contact_leaves_their_deals_and_the_activities_on_deals(api, add):
    contact, colleague = add.contact("Joel Vance"), add.contact("Carmen")
    first, second = add.deal(contact_id=contact), add.deal(contact_id=contact)
    others = add.deal(contact_id=colleague)
    for _ in range(2):
        add.activity(contact_id=contact)
    add.activity(contact_id=contact, follow_up_date=date(2026, 12, 18))
    shared = add.activity(contact_id=contact, deal_id=others)
    colleagues = add.activity(contact_id=colleague)

    preview = api.get(f"/contacts/{contact}/delete-preview").json()
    assert preview == {"name": "Joel Vance", "deals": 2, "activities_deleted": 3, "activities_kept": 1}
    before = how_many(activities)
    assert api.delete(f"/contacts/{contact}").status_code == 204

    assert before - how_many(activities) == preview["activities_deleted"]
    assert ids(activities) == {shared, colleagues}
    assert [api.get(f"/deals/{deal}").json()["contact"] for deal in (first, second)] == [None, None]
    assert api.get(f"/deals/{others}").json()["contact"]["name"] == "Carmen"
    kept = api.get(f"/deals/{others}").json()["timeline"]
    assert [(row["id"], row["contact"]) for row in kept] == [(shared, None)]
    assert ids(contacts) == {colleague}


def test_a_deal_leaves_the_activities_on_contacts(api, add):
    contact = add.contact("Joel Vance")
    deal, other = add.deal("Field crew phones", contact_id=contact), add.deal()
    add.stage_change(deal, "new", "qualified")
    add.stage_change(deal, "qualified", "proposal")
    kept_change = add.stage_change(other, "new", "qualified")
    add.activity(deal_id=deal)
    shared = add.activity(contact_id=contact, deal_id=deal)
    others = add.activity(deal_id=other)

    preview = api.get(f"/deals/{deal}/delete-preview").json()
    assert preview == {"name": "Field crew phones", "stage_changes": 2, "activities_deleted": 1, "activities_kept": 1}
    assert api.delete(f"/deals/{deal}").status_code == 204

    assert ids(deals) == {other}
    assert ids(stage_changes) == {kept_change}
    assert ids(activities) == {shared, others}
    theirs = api.get(f"/contacts/{contact}").json()
    assert theirs["deals"] == []
    assert [(row["id"], row["deal"]) for row in theirs["timeline"]] == [(shared, None)]


def test_an_activity_goes_with_its_follow_up(api, add):
    contact = add.contact()
    activity = add.activity(contact_id=contact, follow_up_date=date(2026, 12, 14))
    assert len(api.get("/dashboard").json()["follow_ups"]["overdue"]) == 1
    assert api.delete(f"/activities/{activity}").status_code == 204
    assert api.get(f"/contacts/{contact}").json()["timeline"] == []
    assert api.get("/dashboard").json()["follow_ups"]["overdue"] == []


def test_a_delete_that_fails_halfway_changes_nothing(api, add, empty_database):
    contact = add.contact()
    activity = add.activity(contact_id=contact)

    def fail_on_the_last_step(conn, cursor, statement, *_):
        if statement.startswith("DELETE FROM contacts"):
            raise OSError("disk full")

    engine = engine_for(empty_database)
    event.listen(engine, "before_cursor_execute", fail_on_the_last_step)
    with pytest.raises(OSError, match="disk full"):
        api.delete(f"/contacts/{contact}")
    event.remove(engine, "before_cursor_execute", fail_on_the_last_step)
    assert ids(activities) == {activity}
    assert ids(contacts) == {contact}
