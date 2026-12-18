from datetime import date, timedelta

from conftest import NOW, TODAY
from sqlalchemy import insert

from accountable import sample_data
from accountable.database import write
from accountable.tables import metadata


def due(days: int) -> date:
    return TODAY + timedelta(days=days)


def test_an_empty_database_has_a_dashboard_of_zeros(api):
    dashboard = api.get("/dashboard").json()
    assert dashboard["today"] == "2026-12-15"
    assert dashboard["late_deals"] == 0
    assert dashboard["open"] == {"count": 0, "value": 0, "expected": 0}
    assert len(dashboard["months"]) == 12
    assert {month["revenue"] for month in dashboard["months"]} == {0}
    assert [stage["stage"] for stage in dashboard["stages"]] == ["new", "qualified", "proposal", "negotiation"]
    assert [step["percent"] for step in dashboard["funnel"]] == [0, 0, 0, 0, 0]
    assert dashboard["follow_ups"] == {"overdue": [], "upcoming": []}
    assert dashboard["recent"] == []


def test_follow_ups_from_before_today_to_seven_days_ahead(api, add):
    contact, deal = add.contact("Joel Vance"), add.deal("Field crew phones")
    days = {number: add.activity(contact_id=contact, follow_up_date=due(number)) for number in (8, 7, 0, -1, -30)}
    add.activity(contact_id=contact, follow_up_date=due(-2), follow_up_done=True)
    add.activity(contact_id=contact)
    both = add.activity(contact_id=contact, deal_id=deal, follow_up_date=due(3), description="Call Joel")

    follow_ups = api.get("/dashboard").json()["follow_ups"]
    assert [row["id"] for row in follow_ups["overdue"]] == [days[-30], days[-1]]
    assert [row["id"] for row in follow_ups["upcoming"]] == [days[0], both, days[7]]
    entry = follow_ups["upcoming"][1]
    assert (entry["description"], entry["follow_up_date"]) == ("Call Joel", "2026-12-18")
    assert (entry["contact"]["name"], entry["deal"]["name"]) == ("Joel Vance", "Field crew phones")


def test_marking_a_follow_up_done_takes_it_off_and_back(api, add):
    activity = add.activity(contact_id=add.contact(), follow_up_date=TODAY)
    api.patch(f"/activities/{activity}", json={"follow_up_done": True})
    assert api.get("/dashboard").json()["follow_ups"]["upcoming"] == []
    api.patch(f"/activities/{activity}", json={"follow_up_done": False})
    assert len(api.get("/dashboard").json()["follow_ups"]["upcoming"]) == 1


def test_recent_activity_is_the_latest_ten_of_both_kinds(api, add):
    contact, deal = add.contact(), add.deal()
    expected = []
    for hour in range(14):
        when = NOW - timedelta(hours=hour)
        if hour % 3 == 0:
            expected.append(("stage_change", add.stage_change(deal, "new", "qualified", when)))
        else:
            expected.append(("activity", add.activity(contact_id=contact, happened_at=when)))
    recent = api.get("/dashboard").json()["recent"]
    assert [(row["kind"], row["id"]) for row in recent] == expected[:10]


def test_a_deal_marked_won_shows_in_this_month_and_leaves_the_open_pipeline(api, add):
    deal = add.deal(stage="proposal", value=5000, probability=50, close_date=date(2027, 3, 3))
    before = api.get("/dashboard").json()
    assert (before["open"], before["months"][-1]["count"]) == ({"count": 1, "value": 5000, "expected": 2500}, 0)
    assert [step["value"] for step in before["funnel"]] == [5000, 5000, 5000, 0, 0]

    api.post(f"/deals/{deal}/move", json={"stage": "won", "before_id": None})
    after = api.get("/dashboard").json()
    assert after["months"][-1] == {"month": "2026-12", "revenue": 5000, "count": 1}
    assert after["open"] == {"count": 0, "value": 0, "expected": 0}
    assert [step["value"] for step in after["funnel"]] == [5000] * 5
    assert (after["recent"][0]["from_stage"], after["recent"][0]["to_stage"]) == ("proposal", "won")


def test_a_lost_deal_counts_up_to_where_it_was_lost(api, add):
    deal = add.deal(stage="new", value=100)

    def funnel() -> list[int]:
        return [step["value"] for step in api.get("/dashboard").json()["funnel"]]

    def move(stage: str) -> None:
        api.post(f"/deals/{deal}/move", json={"stage": stage, "before_id": None})

    move("lost")
    assert funnel() == [100, 0, 0, 0, 0]
    move("proposal")
    move("lost")
    assert funnel() == [100, 100, 100, 0, 0]
    move("won")
    assert funnel() == [100, 100, 100, 100, 100]
    move("lost")
    assert funnel() == [100, 100, 100, 100, 0]


def test_a_deal_added_as_lost_counts_at_new_only(api, add):
    api.post(
        "/deals",
        json={
            "name": "Old one",
            "organization_id": add.organization(),
            "value": 70,
            "stage": "lost",
            "close_date": "2026-12-01",
        },
    )
    assert [step["value"] for step in api.get("/dashboard").json()["funnel"]] == [70, 0, 0, 0, 0]


def test_the_sample_data_gives_the_figures_in_the_chosen_mockup(api):
    rows = sample_data.build(NOW.replace(tzinfo=None))
    with write() as conn:
        for table in metadata.sorted_tables:
            conn.execute(insert(table), rows[table.name])
    dashboard = api.get("/dashboard").json()
    assert dashboard["late_deals"] == 3
    assert dashboard["open"] == {"count": 17, "value": 560200, "expected": 263575}
    assert [month["revenue"] for month in dashboard["months"][-2:]] == [92000, 61000]
    assert [(step["value"], step["percent"]) for step in dashboard["funnel"]] == [
        (1265700, 100),
        (1181200, 93),
        (1021800, 81),
        (797500, 63),
        (578000, 46),
    ]
    assert (len(dashboard["follow_ups"]["overdue"]), len(dashboard["follow_ups"]["upcoming"])) == (4, 6)
    assert len(dashboard["recent"]) == 10
