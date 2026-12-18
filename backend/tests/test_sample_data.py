"""The sample data depends on the day it's made, so its promises are checked for every day of two years."""

import re
from collections import Counter
from datetime import UTC, date, datetime, time, timedelta

import pytest

from accountable import figures
from accountable.rules import ACTIVITY_TYPES, STAGES, STATUSES, change_stage, closed_deal_problems, is_late
from accountable.sample_data import build

DAYS = [date(2027, 1, 1) + timedelta(days=number) for number in range(365 + 366)]
TIMES = [time(0, 1), time(11, 20), time(23, 59)]


@pytest.fixture(scope="module")
def samples() -> list[tuple[datetime, dict]]:
    """The sample data for every day of 2027 and 2028, at different times of day in turn."""
    moments = [datetime.combine(day, TIMES[number % len(TIMES)]) for number, day in enumerate(DAYS)]
    assert moments[-1].date() == date(2028, 12, 31)
    return [(now, build(now)) for now in moments]


def test_the_number_of_records(samples):
    for _, data in samples:
        counts = {table: len(rows) for table, rows in data.items()}
        assert counts.pop("stage_changes") > 0
        assert counts == {"organizations": 15, "contacts": 50, "deals": 40, "activities": 120}


def test_something_was_won_in_each_of_the_last_twelve_months(samples):
    for now, data in samples:
        months = figures.won_by_month(data["deals"], now.date())
        assert len(months) == 12
        assert all(month["count"] for month in months), now


def test_some_deals_are_late_and_others_are_due_in_the_months_ahead(samples):
    for now, data in samples:
        today = now.date()
        assert figures.late_count(data["deals"], today) >= 3
        ahead = {deal["close_date"].strftime("%Y-%m") for deal in data["deals"] if deal["close_date"] > today}
        assert len(ahead) >= 3


def test_follow_ups_are_overdue_and_upcoming(samples):
    for now, data in samples:
        today = now.date()
        due = [
            row["follow_up_date"] for row in data["activities"] if row["follow_up_date"] and not row["follow_up_done"]
        ]
        assert sum(day < today for day in due) >= 3
        assert sum(today <= day <= today + timedelta(days=7) for day in due) >= 3
        assert any(day > today + timedelta(days=7) for day in due)


def test_every_stage_status_and_type_and_six_industries(samples):
    for _, data in samples:
        assert {deal["stage"] for deal in data["deals"]} == set(STAGES)
        assert {contact["status"] for contact in data["contacts"]} == set(STATUSES)
        assert {activity["type"] for activity in data["activities"]} == set(ACTIVITY_TYPES)
        assert len({organization["industry"] for organization in data["organizations"]}) >= 6


def test_nothing_happened_in_the_future(samples):
    for local_now, data in samples:
        now = local_now.astimezone(UTC)
        for rows, column in [
            (data["organizations"], "created_at"),
            (data["contacts"], "created_at"),
            (data["deals"], "created_at"),
            (data["activities"], "happened_at"),
            (data["stage_changes"], "changed_at"),
        ]:
            assert max(row[column] for row in rows) <= now


def test_closed_deals_follow_the_rules(samples):
    for now, data in samples:
        for deal in data["deals"]:
            assert closed_deal_problems(deal, now.date()) == {}


def test_each_deals_stage_changes_lead_to_its_stage(samples):
    for _, data in samples[:40]:
        for deal in data["deals"]:
            changes = [change for change in data["stage_changes"] if change["deal_id"] == deal["id"]]
            times = [deal["created_at"]] + [change["changed_at"] for change in changes]
            assert times == sorted(times)
            stage = "new"
            for change in changes:
                assert change["from_stage"] == stage
                assert change_stage({"stage": stage}, change["to_stage"], deal["close_date"])
                stage = change["to_stage"]
            assert stage == deal["stage"]


def test_activities_come_after_their_deal_was_added(samples):
    for _, data in samples[:40]:
        added = {deal["id"]: deal["created_at"] for deal in data["deals"]}
        for activity in data["activities"]:
            if activity["deal_id"]:
                assert activity["happened_at"] >= added[activity["deal_id"]], activity["description"]


def test_a_deals_main_contact_works_there():
    data = build(datetime(2026, 12, 15, 16, 30))
    works_at = {contact["id"]: contact["organization_id"] for contact in data["contacts"]}
    for deal in data["deals"]:
        assert works_at[deal["contact_id"]] == deal["organization_id"]


def test_only_made_up_addresses_and_phone_numbers():
    data = build(datetime(2026, 12, 15, 16, 30))
    assert all(re.fullmatch(r"[a-z]+\.example", row["website"]) for row in data["organizations"])
    assert all(re.fullmatch(r"[a-z.]+@[a-z]+\.example", row["email"]) for row in data["contacts"])
    assert all(re.fullmatch(r"\(\d{3}\) 555-01\d\d", row["phone"]) for row in data["contacts"])


def test_names_are_not_repeated():
    data = build(datetime(2026, 12, 15, 16, 30))
    for table in ("organizations", "contacts", "deals"):
        assert max(Counter(row["name"] for row in data[table]).values()) == 1


def test_it_is_the_same_every_time():
    now = datetime(2026, 12, 15, 16, 30)
    assert build(now) == build(now)


def test_late_deals_on_the_day_in_the_mockup():
    data = build(datetime(2026, 12, 15, 16, 30))
    late = {deal["name"] for deal in data["deals"] if is_late(deal["stage"], deal["close_date"], date(2026, 12, 15))}
    assert late == {"Cellar monitoring", "Design file storage", "Support plan renewal"}
    assert figures.open_totals(data["deals"]) == {"count": 17, "value": 560200, "expected": 263575}
