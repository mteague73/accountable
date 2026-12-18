import json
from datetime import date

import pytest

from accountable import figures
from accountable.config import ROOT

CASES = json.loads((ROOT / "fixtures" / "figures.json").read_text(encoding="utf-8"))


@pytest.fixture(params=CASES, ids=[case["name"] for case in CASES])
def case(request) -> dict:
    deals = [{**deal, "close_date": date.fromisoformat(deal["close_date"])} for deal in request.param["deals"]]
    return {**request.param, "deals": deals, "today": date.fromisoformat(request.param["today"])}


def test_open_pipeline(case):
    assert figures.open_totals(case["deals"]) == case["open"]


def test_each_stage(case):
    assert figures.stage_totals(case["deals"]) == case["stages"]


def test_late_deals(case):
    assert figures.late_count(case["deals"], case["today"]) == case["late"]


def test_won_by_month(case):
    months = figures.won_by_month(case["deals"], case["today"])
    assert len(months) == 12
    won = {month["month"]: [month["revenue"], month["count"]] for month in months if month["count"]}
    assert won == case["won_by_month"]
    assert all(month["revenue"] == 0 for month in months if not month["count"])


def test_funnel(case):
    steps = figures.funnel(case["deals"])
    assert {step["stage"]: [step["value"], step["percent"]] for step in steps} == case["funnel"]


def test_the_twelve_months_across_a_new_year():
    months = figures.last_months(date(2027, 1, 31))
    assert months[0] == "2026-02"
    assert months[-2:] == ["2026-12", "2027-01"]
    assert len(months) == 12
    assert figures.last_months(date(2026, 12, 1)) == [f"2026-{month:02}" for month in range(1, 13)]


def test_halves_round_up():
    assert [figures.rounded_division(n, 100) for n in (49, 50, 149, 150, 250)] == [0, 1, 1, 2, 3]
