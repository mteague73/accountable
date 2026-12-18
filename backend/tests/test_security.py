"""There's no sign-in, so the API only answers this computer, and other websites can't use it."""

import pytest
from fastapi.testclient import TestClient

from accountable.app import app


@pytest.mark.parametrize("host", ["evil.example", "accountable.example:8000", "192.168.1.20:8000", "localhost.evil.example"])
def test_requests_for_another_host_name_are_refused(api, host):
    reply = api.get("/dashboard", headers={"host": host})
    assert reply.status_code == 400
    assert "follow_ups" not in reply.text


@pytest.mark.parametrize("host", ["localhost:8000", "127.0.0.1:8000", "localhost:5173"])
def test_requests_for_this_computer_are_answered(api, host):
    assert api.get("/dashboard", headers={"host": host}).status_code == 200


def test_no_other_site_is_given_permission(api):
    origin = {"origin": "https://evil.example"}
    reply = api.get("/organizations", headers=origin)
    assert not [name for name in reply.headers if name.startswith("access-control")]
    asking_first = api.options(
        "/organizations/1", headers={**origin, "access-control-request-method": "DELETE"}
    )
    assert asking_first.status_code == 405
    assert not [name for name in asking_first.headers if name.startswith("access-control")]


@pytest.mark.parametrize("kind", ["text/plain", "application/x-www-form-urlencoded", None])
def test_another_site_cannot_add_records_with_a_plain_form(api, kind):
    """A browser sends these to any address without asking first, so they mustn't work."""
    headers = {"origin": "https://evil.example"} | ({"content-type": kind} if kind else {})
    reply = api.post("/organizations", content=b'{"name": "Planted"}', headers=headers)
    assert reply.status_code == 422
    assert api.get("/organizations").json() == []


def test_the_api_does_not_describe_itself():
    with TestClient(app, base_url="http://localhost:8000") as client:
        for path in ("/docs", "/redoc", "/openapi.json"):
            assert client.get(path).status_code == 404
