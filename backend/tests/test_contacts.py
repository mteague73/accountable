import pytest


def test_adding_listing_opening_and_editing(api, add):
    organization = add.organization("Vantor Energy")
    added = api.post(
        "/contacts",
        json={
            "name": "Joel Vance",
            "email": "joel@vantor.example",
            "phone": "(918) 555-0135",
            "job_title": "Field Lead",
            "organization_id": organization,
            "status": "customer",
        },
    )
    assert added.status_code == 201
    expected = {
        "id": added.json()["id"],
        "name": "Joel Vance",
        "email": "joel@vantor.example",
        "phone": "(918) 555-0135",
        "job_title": "Field Lead",
        "status": "customer",
        "organization": {"id": organization, "name": "Vantor Energy"},
    }
    assert added.json() == expected
    assert api.get("/contacts").json() == [expected]
    assert api.get(f"/contacts/{expected['id']}").json() == {**expected, "deals": [], "timeline": []}

    edited = api.patch(f"/contacts/{expected['id']}", json={"status": "qualified", "organization_id": None})
    assert edited.json() == {**expected, "status": "qualified", "organization": None}
    assert api.get("/contacts").json() == [edited.json()]


def test_a_contact_needs_only_a_name_and_starts_as_a_lead(api):
    added = api.post("/contacts", json={"name": "Jerome"})
    assert added.status_code == 201
    assert added.json()["status"] == "lead"
    assert added.json()["organization"] is None


@pytest.mark.parametrize(
    ("change", "errors"),
    [
        ({"name": "  "}, {"name": "Enter a name."}),
        ({"status": "friend"}, {"status": "Choose a status."}),
        ({"status": None}, {"status": "Choose a status."}),
        ({"email": "joel"}, {"email": "Enter an email address like name@acme.com."}),
        ({"email": "joel@vantor"}, {"email": "Enter an email address like name@acme.com."}),
        ({"email": "joel vance@vantor.example"}, {"email": "Enter an email address like name@acme.com."}),
        ({"organization_id": 99}, {"organization_id": "This organization no longer exists. Choose another."}),
        ({"name": "", "email": "x"}, {"name": "Enter a name.", "email": "Enter an email address like name@acme.com."}),
    ],
)
def test_what_is_refused(api, add, change, errors):
    reply = api.post("/contacts", json={"name": "Joel", **change})
    assert (reply.status_code, reply.json()) == (422, {"errors": errors})
    contact = add.contact("Before")
    reply = api.patch(f"/contacts/{contact}", json=change)
    assert (reply.status_code, reply.json()) == (422, {"errors": errors})
    assert api.get(f"/contacts/{contact}").json()["name"] == "Before"


def test_their_page_shows_the_deals_they_are_the_main_contact_on(api, add):
    contact, other = add.contact("Joel"), add.contact("Ruth")
    deal = add.deal(contact_id=contact)
    add.deal(contact_id=other)
    assert [row["id"] for row in api.get(f"/contacts/{contact}").json()["deals"]] == [deal]


def test_one_that_has_gone(api):
    expected = (404, {"message": "This contact no longer exists."})
    for reply in (
        api.get("/contacts/7"),
        api.patch("/contacts/7", json={"name": "A"}),
        api.delete("/contacts/7"),
        api.get("/contacts/7/delete-preview"),
    ):
        assert (reply.status_code, reply.json()) == expected
