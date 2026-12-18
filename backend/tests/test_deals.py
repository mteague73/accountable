from datetime import date

import pytest

TODAY = "2026-12-15"


@pytest.fixture
def new_deal(add) -> dict:
    return {
        "name": "Field crew phones",
        "organization_id": add.organization(),
        "value": 37800,
        "close_date": "2027-01-08",
    }


def history(api, deal_id: int) -> list[tuple[str, str]]:
    entries = api.get(f"/deals/{deal_id}").json()["timeline"]
    return [(row["from_stage"], row["to_stage"]) for row in entries if row["kind"] == "stage_change"]


def test_adding_listing_opening_and_editing(api, add, new_deal):
    contact = add.contact("Joel Vance")
    added = api.post("/deals", json={**new_deal, "contact_id": contact, "stage": "proposal", "probability": 60})
    assert added.status_code == 201
    expected = {
        "id": added.json()["id"],
        "name": "Field crew phones",
        "organization": {"id": new_deal["organization_id"], "name": "Vantor Energy"},
        "contact": {"id": contact, "name": "Joel Vance"},
        "stage": "proposal",
        "value": 37800,
        "probability": 60,
        "close_date": "2027-01-08",
    }
    assert added.json() == expected
    assert api.get("/deals").json() == [expected]
    assert api.get(f"/deals/{expected['id']}").json() == {**expected, "timeline": []}

    edited = api.patch(f"/deals/{expected['id']}", json={"value": 0, "contact_id": None})
    assert edited.json() == {**expected, "value": 0, "contact": None}
    assert api.get("/deals").json() == [edited.json()]


@pytest.mark.parametrize(
    ("stage", "probability"),
    [("new", 10), ("qualified", 25), ("proposal", 50), ("negotiation", 75), ("won", 100), ("lost", 0)],
)
def test_a_new_deal_gets_its_stages_usual_probability_and_no_history(api, new_deal, stage, probability):
    added = api.post("/deals", json={**new_deal, "stage": stage, "close_date": TODAY}).json()
    assert (added["stage"], added["probability"]) == (stage, probability)
    assert history(api, added["id"]) == []


def test_a_new_deal_goes_to_the_top_of_its_column(api, new_deal):
    first, second = (api.post("/deals", json=new_deal).json()["id"] for _ in range(2))
    assert [row["id"] for row in api.get("/deals").json()] == [second, first]


@pytest.mark.parametrize(
    ("change", "errors"),
    [
        ({"name": " "}, {"name": "Enter a name."}),
        ({"organization_id": None}, {"organization_id": "Choose an organization."}),
        ({"organization_id": 99}, {"organization_id": "This organization no longer exists. Choose another."}),
        ({"contact_id": 99}, {"contact_id": "This contact no longer exists. Choose another."}),
        ({"stage": "maybe"}, {"stage": "Choose a stage."}),
        ({"value": None}, {"value": "Enter the value in whole dollars, zero or more."}),
        ({"value": -1}, {"value": "Enter the value in whole dollars, zero or more."}),
        ({"value": 10.5}, {"value": "Enter the value in whole dollars, zero or more."}),
        ({"value": "12500"}, {"value": "Enter the value in whole dollars, zero or more."}),
        ({"value": 1_000_000_000}, {"value": "Enter a value under $1 billion."}),
        ({"probability": 101}, {"probability": "Enter a whole number from 0 to 100."}),
        ({"probability": -1}, {"probability": "Enter a whole number from 0 to 100."}),
        ({"probability": 33.3}, {"probability": "Enter a whole number from 0 to 100."}),
        ({"close_date": None}, {"close_date": "Enter a close date."}),
        ({"close_date": ""}, {"close_date": "Enter a close date."}),
        ({"close_date": "2027-02-30"}, {"close_date": "Enter a close date."}),
        (
            {"stage": "won", "close_date": "2026-12-16"},
            {"close_date": "The close date of a won deal can't be after today."},
        ),
        (
            {"stage": "lost", "close_date": TODAY, "probability": 20},
            {"probability": "The probability of a lost deal is always 0%."},
        ),
    ],
)
def test_what_is_refused(api, add, new_deal, change, errors):
    reply = api.post("/deals", json={**new_deal, **change})
    assert (reply.status_code, reply.json()) == (422, {"errors": errors})
    deal = add.deal("Before")
    reply = api.patch(f"/deals/{deal}", json=change)
    assert (reply.status_code, reply.json()) == (422, {"errors": errors})
    assert api.get(f"/deals/{deal}").json()["name"] == "Before"
    assert history(api, deal) == []


def test_values_up_to_the_limit_are_allowed(api, new_deal):
    assert api.post("/deals", json={**new_deal, "value": 999_999_999}).status_code == 201


def test_missing_fields_are_all_explained_at_once(api):
    assert api.post("/deals", json={}).json() == {
        "errors": {
            "name": "Enter a name.",
            "organization_id": "Choose an organization.",
            "value": "Enter the value in whole dollars, zero or more.",
            "close_date": "Enter a close date.",
        }
    }


def test_editing_the_stage_brings_its_probability_and_close_date(api, add):
    deal = add.deal(stage="proposal", probability=60)
    edited = api.patch(f"/deals/{deal}", json={"stage": "won"}).json()
    assert (edited["stage"], edited["probability"], edited["close_date"]) == ("won", 100, TODAY)
    assert history(api, deal) == [("proposal", "won")]


def test_what_is_typed_with_a_new_stage_wins(api, add):
    deal = add.deal(stage="new")
    edited = api.patch(f"/deals/{deal}", json={"stage": "qualified", "probability": 40, "close_date": "2027-05-01"})
    assert (edited.json()["probability"], edited.json()["close_date"]) == (40, "2027-05-01")
    edited = api.patch(f"/deals/{deal}", json={"stage": "won", "close_date": "2026-12-01"})
    assert (edited.json()["probability"], edited.json()["close_date"]) == (100, "2026-12-01")


def test_back_to_an_open_stage_keeps_the_close_date(api, add):
    deal = add.deal(stage="won", probability=100, close_date=date(2026, 11, 3))
    edited = api.patch(f"/deals/{deal}", json={"stage": "negotiation"}).json()
    assert (edited["stage"], edited["probability"], edited["close_date"]) == ("negotiation", 75, "2026-11-03")


def test_a_closed_deal_keeps_its_rules_when_only_one_field_changes(api, add):
    deal = add.deal(stage="won", probability=100, close_date=date(2026, 11, 3))
    assert api.patch(f"/deals/{deal}", json={"probability": 90}).status_code == 422
    assert api.patch(f"/deals/{deal}", json={"close_date": "2026-12-16"}).status_code == 422
    assert api.patch(f"/deals/{deal}", json={"close_date": TODAY}).status_code == 200


def test_sending_the_same_stage_is_not_a_move(api, add):
    first, second = add.deal(stage="new", probability=33), add.deal(stage="new")
    api.patch(f"/deals/{second}", json={"stage": "new", "name": "Renamed"})
    assert api.get(f"/deals/{first}").json()["probability"] == 33
    assert history(api, second) == []
    assert [row["id"] for row in api.get("/deals").json()] == [first, second]


def test_one_that_has_gone(api):
    expected = (404, {"message": "This deal no longer exists."})
    for reply in (
        api.get("/deals/7"),
        api.patch("/deals/7", json={"name": "A"}),
        api.post("/deals/7/move", json={"stage": "won", "before_id": None}),
        api.delete("/deals/7"),
        api.get("/deals/7/delete-preview"),
    ):
        assert (reply.status_code, reply.json()) == expected
