from datetime import timedelta

import pytest
from conftest import NOW


def ago(hours: float):
    return NOW - timedelta(hours=hours)


@pytest.fixture
def records(add) -> dict[str, int]:
    """An organization with a contact and a deal, and a contact and a deal elsewhere."""
    ours, theirs = add.organization("Ours"), add.organization("Theirs")
    contact, other_contact = add.contact(organization_id=ours), add.contact(organization_id=theirs)
    deal = add.deal(organization_id=ours, contact_id=contact)
    other_deal = add.deal(organization_id=theirs)
    return {
        "organization": ours,
        "contact": contact,
        "deal": deal,
        "contact only": add.activity(contact_id=contact, happened_at=ago(5)),
        "deal only": add.activity(deal_id=deal, happened_at=ago(4)),
        "both": add.activity(contact_id=contact, deal_id=deal, happened_at=ago(3)),
        "our contact, their deal": add.activity(contact_id=contact, deal_id=other_deal, happened_at=ago(2)),
        "their contact, our deal": add.activity(contact_id=other_contact, deal_id=deal, happened_at=ago(1)),
        "theirs": add.activity(contact_id=other_contact, deal_id=other_deal, happened_at=ago(0.5)),
        "our change": add.stage_change(deal, "new", "qualified", ago(3.5)),
        "their change": add.stage_change(other_deal, "new", "qualified", ago(0.2)),
    }


def seen(reply, records) -> list[str]:
    # The first three are the records themselves.
    entries = list(records.items())[3:]
    names = {("stage_change" if "change" in name else "activity", number): name for name, number in entries}
    return [names[row["kind"], row["id"]] for row in reply.json()["timeline"]]


def test_a_contacts_timeline_has_their_activities(api, records):
    reply = api.get(f"/contacts/{records['contact']}")
    assert seen(reply, records) == ["our contact, their deal", "both", "contact only"]


def test_a_deals_timeline_also_has_its_stage_changes(api, records):
    reply = api.get(f"/deals/{records['deal']}")
    assert seen(reply, records) == ["their contact, our deal", "both", "our change", "deal only"]


def test_an_organizations_timeline_has_everything_once(api, records):
    reply = api.get(f"/organizations/{records['organization']}")
    assert seen(reply, records) == [
        "their contact, our deal",
        "our contact, their deal",
        "both",
        "our change",
        "deal only",
        "contact only",
    ]


def test_entries_at_the_same_moment_are_newest_added_first(api, add):
    contact = add.contact()
    first, second = add.activity(contact_id=contact), add.activity(contact_id=contact)
    assert [row["id"] for row in api.get(f"/contacts/{contact}").json()["timeline"]] == [second, first]


def test_it_follows_when_things_happened_not_when_they_were_typed_in(api, add):
    contact = add.contact()
    later = add.activity(contact_id=contact, happened_at=ago(1))
    earlier = add.activity(contact_id=contact, happened_at=ago(9))
    assert [row["id"] for row in api.get(f"/contacts/{contact}").json()["timeline"]] == [later, earlier]
