import pytest


def test_adding_listing_opening_and_editing(api):
    added = api.post(
        "/organizations",
        json={"name": " Vantor Energy ", "website": "vantor.example", "industry": "Energy", "notes": "Three counties."},
    )
    assert added.status_code == 201
    expected = {
        "id": added.json()["id"],
        "name": "Vantor Energy",
        "website": "vantor.example",
        "industry": "Energy",
        "notes": "Three counties.",
        "contact_count": 0,
        "deal_count": 0,
        "open_pipeline": 0,
    }
    assert added.json() == expected
    assert api.get("/organizations").json() == [expected]
    opened = api.get(f"/organizations/{expected['id']}").json()
    assert opened == {**expected, "contacts": [], "deals": [], "timeline": []}

    edited = api.patch(f"/organizations/{expected['id']}", json={"industry": "Power"})
    assert edited.status_code == 200
    assert edited.json() == {**expected, "industry": "Power"}
    assert api.get("/organizations").json() == [{**expected, "industry": "Power"}]


def test_only_a_name_is_needed_and_blanks_are_stored_as_nothing(api):
    added = api.post("/organizations", json={"name": "Vantor", "website": "", "industry": "  ", "notes": None})
    assert added.status_code == 201
    assert [added.json()[field] for field in ("website", "industry", "notes")] == [None, None, None]


@pytest.mark.parametrize("name", [None, "", "   "])
def test_a_name_is_required(api, add, name):
    expected = {"errors": {"name": "Enter a name."}}
    reply = api.post("/organizations", json={"name": name})
    assert (reply.status_code, reply.json()) == (422, expected)
    reply = api.patch(f"/organizations/{add.organization()}", json={"name": name})
    assert (reply.status_code, reply.json()) == (422, expected)


def test_a_missing_name_is_explained(api):
    assert api.post("/organizations", json={}).json() == {"errors": {"name": "Enter a name."}}


@pytest.mark.parametrize(
    "website", ["acme.com", "www.acme.co.uk", "https://acme.com", "http://acme.com/about?x=1#team", "ACME.com:8080/a"]
)
def test_sensible_websites_are_accepted_as_typed(api, website):
    reply = api.post("/organizations", json={"name": "Acme", "website": website})
    assert (reply.status_code, reply.json()["website"]) == (201, website)


@pytest.mark.parametrize(
    "website", ["acme", "acme .com", "javascript:alert(1)", "ftp://acme.com", "a@acme.com", "acme..com"]
)
def test_other_websites_are_refused(api, website):
    reply = api.post("/organizations", json={"name": "Acme", "website": website})
    assert (reply.status_code, reply.json()) == (422, {"errors": {"website": "Enter a web address like acme.com."}})


def test_its_numbers_count_every_deal_but_add_up_only_open_ones(api, add):
    organization = add.organization()
    add.contact(organization_id=organization)
    add.contact(organization_id=organization)
    add.deal(organization_id=organization, value=1000, stage="new")
    add.deal(organization_id=organization, value=200, stage="negotiation")
    add.deal(organization_id=organization, value=40, stage="won")
    add.deal(organization_id=organization, value=8, stage="lost")
    add.deal(value=50_000)
    record = next(row for row in api.get("/organizations").json() if row["id"] == organization)
    assert (record["contact_count"], record["deal_count"], record["open_pipeline"]) == (2, 4, 1200)


def test_opening_one_shows_its_own_contacts_and_deals(api, add):
    organization, other = add.organization("Vantor"), add.organization("Other")
    contact = add.contact("Joel Vance", organization_id=organization)
    add.contact("Somebody Else", organization_id=other)
    deal = add.deal("Field crew phones", organization_id=organization, contact_id=contact)
    add.deal("Another deal", organization_id=other)
    opened = api.get(f"/organizations/{organization}").json()
    assert [(row["id"], row["name"]) for row in opened["contacts"]] == [(contact, "Joel Vance")]
    assert [(row["id"], row["name"]) for row in opened["deals"]] == [(deal, "Field crew phones")]
    assert opened["deals"][0]["contact"] == {"id": contact, "name": "Joel Vance"}


def test_two_can_have_the_same_name(api):
    assert [api.post("/organizations", json={"name": "Acme"}).status_code for _ in range(2)] == [201, 201]


def test_one_that_has_gone(api):
    expected = (404, {"message": "This organization no longer exists."})
    for reply in (
        api.get("/organizations/7"),
        api.patch("/organizations/7", json={"name": "A"}),
        api.delete("/organizations/7"),
        api.get("/organizations/7/delete-preview"),
    ):
        assert (reply.status_code, reply.json()) == expected


def test_fields_that_do_not_exist_are_refused(api):
    reply = api.post("/organizations", json={"name": "Acme", "owner": "Me"})
    assert (reply.status_code, reply.json()) == (422, {"errors": {"owner": "There's no such field."}})
