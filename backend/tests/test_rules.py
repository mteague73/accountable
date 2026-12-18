from datetime import date

import pytest

from accountable.rules import change_stage, closed_deal_problems, is_late, is_overdue, last_upcoming_day

TODAY = date(2026, 12, 15)
IN_MARCH = date(2027, 3, 3)


def deal(stage: str, probability: int = 33, close_date: date = IN_MARCH) -> dict:
    return {"stage": stage, "probability": probability, "close_date": close_date}


@pytest.mark.parametrize(
    ("stage", "probability"), [("new", 10), ("qualified", 25), ("proposal", 50), ("negotiation", 75)]
)
def test_an_open_stage_brings_its_usual_probability_and_keeps_the_close_date(stage, probability):
    assert change_stage(deal("won"), stage, TODAY) == {"stage": stage, "probability": probability}


@pytest.mark.parametrize(("stage", "probability"), [("won", 100), ("lost", 0)])
def test_won_and_lost_close_the_deal_today(stage, probability):
    changes = change_stage(deal("proposal"), stage, TODAY)
    assert changes == {"stage": stage, "probability": probability, "close_date": TODAY}


def test_won_to_lost_also_closes_today():
    assert change_stage(deal("won", 100, date(2026, 11, 2)), "lost", TODAY)["close_date"] == TODAY


def test_a_date_and_probability_given_by_hand_win():
    earlier = date(2026, 12, 1)
    given = {"close_date": earlier}
    assert {**change_stage(deal("proposal"), "won", TODAY), **given}["close_date"] == earlier


def test_the_same_stage_changes_nothing():
    assert change_stage(deal("proposal", 42), "proposal", TODAY) == {}


def test_a_closed_deal_has_a_fixed_probability_and_a_date_up_to_today():
    assert closed_deal_problems(deal("won", 100, TODAY), TODAY) == {}
    assert closed_deal_problems(deal("lost", 0, date(2026, 1, 1)), TODAY) == {}
    assert closed_deal_problems(deal("won", 60, IN_MARCH), TODAY) == {
        "probability": "The probability of a won deal is always 100%.",
        "close_date": "The close date of a won deal can't be after today.",
    }
    assert closed_deal_problems(deal("proposal", 60, IN_MARCH), TODAY) == {}


@pytest.mark.parametrize("stage", ["new", "qualified", "proposal", "negotiation"])
def test_late_means_open_and_before_today(stage):
    assert is_late(stage, date(2026, 12, 14), TODAY)
    assert not is_late(stage, TODAY, TODAY)
    assert not is_late(stage, date(2026, 12, 16), TODAY)


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_closed_deals_are_never_late(stage):
    assert not is_late(stage, date(2020, 1, 1), TODAY)


def test_follow_ups_are_overdue_from_the_day_after():
    assert is_overdue(date(2026, 12, 14), TODAY)
    assert not is_overdue(TODAY, TODAY)


def test_upcoming_follow_ups_cross_into_the_next_year():
    assert last_upcoming_day(TODAY) == date(2026, 12, 22)
    assert last_upcoming_day(date(2026, 12, 28)) == date(2027, 1, 4)
    assert last_upcoming_day(date(2028, 2, 26)) == date(2028, 3, 4)
