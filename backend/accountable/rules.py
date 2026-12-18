"""The rules about deals and follow-ups. Nothing here uses the database or reads the clock."""

from collections.abc import Mapping
from datetime import date, timedelta
from typing import Any

OPEN_STAGES = ("new", "qualified", "proposal", "negotiation")
CLOSED_STAGES = ("won", "lost")
STAGES = OPEN_STAGES + CLOSED_STAGES

USUAL_PROBABILITY = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}

STAGE_NAMES = {stage: stage.capitalize() for stage in STAGES}

STATUSES = ("lead", "qualified", "customer")
ACTIVITY_TYPES = ("note", "call", "email")

# Keeps the sums in the browser exact. $1 billion is far above any deal a small business makes.
VALUE_LIMIT = 1_000_000_000

FOLLOW_UP_DAYS = 7


def change_stage(deal: Mapping[str, Any], stage: str, today: date) -> dict[str, Any]:
    """What changes about a deal when it moves to a stage. Nothing, if it's already there."""
    if stage == deal["stage"]:
        return {}
    changes = {"stage": stage, "probability": USUAL_PROBABILITY[stage]}
    if stage in CLOSED_STAGES:
        changes["close_date"] = today
    return changes


def closed_deal_problems(deal: Mapping[str, Any], today: date) -> dict[str, str]:
    """What's wrong with a deal's probability or close date for its stage, by field."""
    stage = deal["stage"]
    if stage not in CLOSED_STAGES:
        return {}
    problems = {}
    if deal["probability"] != USUAL_PROBABILITY[stage]:
        problems["probability"] = f"The probability of a {stage} deal is always {USUAL_PROBABILITY[stage]}%."
    if deal["close_date"] > today:
        problems["close_date"] = f"The close date of a {stage} deal can't be after today."
    return problems


def is_late(stage: str, close_date: date, today: date) -> bool:
    return stage in OPEN_STAGES and close_date < today


def is_overdue(follow_up_date: date, today: date) -> bool:
    return follow_up_date < today


def last_upcoming_day(today: date) -> date:
    """The last day that counts as upcoming for a follow-up."""
    return today + timedelta(days=FOLLOW_UP_DAYS)
