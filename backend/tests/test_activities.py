from datetime import date, timedelta

import pytest
from conftest import NOW


@pytest.fixture
def new_activity(add) -> dict:
    return {
        "type": "call",
        "description": "Wants handsets that survive a drop.",
        "happened_at": (NOW - timedelta(hours=1)).isoformat(),
        "contact_id": add.contact("Joel Vance"),
    }


def test_logging_one_against_a_contact_and_a_deal(api, add, new_activity):
    deal = add.deal("Field crew phones")
    logged = api.post("/activities", json={**new_activity, "deal_id": deal, "follow_up_date": "2026-12-18"})
    assert logged.status_code == 201
    entry = logged.json()
    assert entry == {
        "kind": "activity",
        "id": entry["id"],
        "type": "call",
        "description": "Wants handsets that survive a drop.",
        "happened_at": entry["happened_at"],
        "contact": {"id": new_activity["contact_id"], "name": "Joel Vance"},
        "deal": {"id": deal, "name": "Field crew phones"},
        "follow_up_date": "2026-12-18",
        "follow_up_done": False,
    }
    assert api.get(f"/contacts/{new_activity['contact_id']}").json()["timeline"] == [entry]
    assert api.get(f"/deals/{deal}").json()["timeline"] == [entry]


def test_a_contact_or_a_deal_is_enough_on_its_own(api, add, new_activity):
    assert api.post("/activities", json=new_activity).json()["deal"] is None
    on_a_deal = api.post("/activities", json={**new_activity, "contact_id": None, "deal_id": add.deal()})
    assert (on_a_deal.status_code, on_a_deal.json()["contact"]) == (201, None)


@pytest.mark.parametrize(
    ("change", "errors"),
    [
        ({"contact_id": None}, {"contact_id": "Choose a contact, a deal or both."}),
        ({"contact_id": 99}, {"contact_id": "This contact no longer exists. Choose another."}),
        ({"deal_id": 99}, {"deal_id": "This deal no longer exists. Choose another."}),
        ({"type": "meeting"}, {"type": "Choose a type."}),
        ({"description": "  "}, {"description": "Enter a description."}),
        ({"happened_at": None}, {"happened_at": "Enter when it happened."}),
        ({"happened_at": "2026-12-15T10:00:00"}, {"happened_at": "Enter when it happened."}),
        ({"happened_at": (NOW + timedelta(minutes=1)).isoformat()}, {"happened_at": "This can't be in the future."}),
        ({"follow_up_date": "soon"}, {"follow_up_date": "Enter a date for the follow-up."}),
    ],
)
def test_what_is_refused(api, new_activity, change, errors):
    reply = api.post("/activities", json={**new_activity, **change})
    assert (reply.status_code, reply.json()) == (422, {"errors": errors})
    logged = api.post("/activities", json=new_activity).json()
    reply = api.patch(f"/activities/{logged['id']}", json=change)
    assert (reply.status_code, reply.json()) == (422, {"errors": errors})
    assert api.get(f"/contacts/{new_activity['contact_id']}").json()["timeline"] == [logged]


def test_right_now_is_allowed(api, new_activity):
    assert api.post("/activities", json={**new_activity, "happened_at": NOW.isoformat()}).status_code == 201


def test_marking_a_follow_up_done_and_not_done(api, add):
    activity = add.activity(contact_id=add.contact(), follow_up_date=date(2026, 12, 14))
    for done in (True, False):
        edited = api.patch(f"/activities/{activity}", json={"follow_up_done": done}).json()
        assert (edited["follow_up_done"], edited["follow_up_date"]) == (done, "2026-12-14")


def test_without_a_follow_up_date_there_is_nothing_to_mark_done(api, add, new_activity):
    assert api.post("/activities", json={**new_activity, "follow_up_done": True}).json()["follow_up_done"] is False
    activity = add.activity(contact_id=add.contact(), follow_up_date=date(2026, 12, 14), follow_up_done=True)
    edited = api.patch(f"/activities/{activity}", json={"follow_up_date": None}).json()
    assert (edited["follow_up_done"], edited["follow_up_date"]) == (False, None)


def test_editing_can_move_it_from_a_contact_to_a_deal(api, add, new_activity):
    deal = add.deal()
    logged = api.post("/activities", json=new_activity).json()
    edited = api.patch(f"/activities/{logged['id']}", json={"contact_id": None, "deal_id": deal, "type": "email"})
    assert (edited.json()["contact"], edited.json()["deal"]["id"], edited.json()["type"]) == (None, deal, "email")
    assert api.get(f"/contacts/{new_activity['contact_id']}").json()["timeline"] == []
    assert api.get(f"/deals/{deal}").json()["timeline"] == [edited.json()]


def test_one_that_has_gone(api):
    for reply in (api.patch("/activities/7", json={"type": "note"}), api.delete("/activities/7")):
        assert (reply.status_code, reply.json()) == (404, {"message": "This activity no longer exists."})
