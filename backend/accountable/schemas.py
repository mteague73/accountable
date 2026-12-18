"""What each request may contain, and what to say in plain words when something's wrong with it."""

import re
from collections.abc import Sequence
from datetime import date
from typing import Annotated, Any, Literal

from pydantic import AfterValidator, AwareDatetime, BaseModel, BeforeValidator, ConfigDict, Field

from accountable.rules import VALUE_LIMIT

# The browser checks the same patterns, in `frontend/src/forms/checks.ts`.
EMAIL = re.compile(r"[^\s@]+@[^\s@.]+(\.[^\s@.]+)+")
WEBSITE = re.compile(r"(https?://)?[^\s./?#:@]+(\.[^\s./?#:@]+)+(:\d+)?([/?#]\S*)?", re.IGNORECASE)

# What to say when a field is missing or isn't the right kind of thing.
MESSAGES = {
    "name": "Enter a name.",
    "email": "Enter an email address like name@acme.com.",
    "website": "Enter a web address like acme.com.",
    "status": "Choose a status.",
    "organization_id": "Choose an organization.",
    "contact_id": "Choose a contact.",
    "deal_id": "Choose a deal.",
    "stage": "Choose a stage.",
    "value": "Enter the value in whole dollars, zero or more.",
    "probability": "Enter a whole number from 0 to 100.",
    "close_date": "Enter a close date.",
    "type": "Choose a type.",
    "description": "Enter a description.",
    "happened_at": "Enter when it happened.",
    "follow_up_date": "Enter a date for the follow-up.",
}


def plain_errors(errors: Sequence[Any]) -> dict[str, str]:
    """Pydantic's errors as one message for each field."""
    messages: dict[str, str] = {}
    for error in errors:
        location = [part for part in error["loc"] if part != "body"]
        field = str(location[0]) if location else "request"
        if error["type"] == "value_error":
            message = str(error["ctx"]["error"])
        elif error["type"] == "extra_forbidden":
            message = "There's no such field."
        else:
            message = MESSAGES.get(field, "This isn't something Accountable understands.")
        messages.setdefault(field, message)
    return messages


def _blank_is_nothing(value: Any) -> Any:
    return None if isinstance(value, str) and not value.strip() else value


def _email(value: str | None) -> str | None:
    if value is not None and not EMAIL.fullmatch(value):
        raise ValueError(MESSAGES["email"])
    return value


def _website(value: str | None) -> str | None:
    if value is not None and not WEBSITE.fullmatch(value):
        raise ValueError(MESSAGES["website"])
    return value


def _under_the_limit(value: int) -> int:
    if value >= VALUE_LIMIT:
        raise ValueError("Enter a value under $1 billion.")
    return value


Text = Annotated[str, Field(min_length=1)]
OptionalText = Annotated[str | None, BeforeValidator(_blank_is_nothing)]
Email = Annotated[OptionalText, AfterValidator(_email)]
Website = Annotated[OptionalText, AfterValidator(_website)]
RecordId = Annotated[int, Field(strict=True, ge=1, lt=2**63)]
Dollars = Annotated[int, Field(strict=True, ge=0), AfterValidator(_under_the_limit)]
Percent = Annotated[int, Field(strict=True, ge=0, le=100)]
Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
Status = Literal["lead", "qualified", "customer"]
ActivityType = Literal["note", "call", "email"]


class Request(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    def given(self) -> dict[str, Any]:
        """Only the fields that were sent."""
        return self.model_dump(exclude_unset=True)


class NewOrganization(Request):
    name: Text
    website: Website = None
    industry: OptionalText = None
    notes: OptionalText = None


class NewContact(Request):
    name: Text
    email: Email = None
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: RecordId | None = None
    status: Status = "lead"


class NewDeal(Request):
    name: Text
    organization_id: RecordId
    contact_id: RecordId | None = None
    stage: Stage = "new"
    value: Dollars
    # Without one, it's the stage's usual probability.
    probability: Percent | None = None
    close_date: date


class NewActivity(Request):
    type: ActivityType
    description: Text
    happened_at: AwareDatetime
    contact_id: RecordId | None = None
    deal_id: RecordId | None = None
    follow_up_date: date | None = None
    follow_up_done: bool = False


# For a change, every field can be left out. Pydantic doesn't check a default, so a field that's left
# out is fine, but sending an empty name isn't.
_LEFT_OUT: Any = None


class OrganizationChange(Request):
    name: Text = _LEFT_OUT
    website: Website = None
    industry: OptionalText = None
    notes: OptionalText = None


class ContactChange(Request):
    name: Text = _LEFT_OUT
    email: Email = None
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: RecordId | None = None
    status: Status = _LEFT_OUT


class DealChange(Request):
    name: Text = _LEFT_OUT
    organization_id: RecordId = _LEFT_OUT
    contact_id: RecordId | None = None
    stage: Stage = _LEFT_OUT
    value: Dollars = _LEFT_OUT
    probability: Percent = _LEFT_OUT
    close_date: date = _LEFT_OUT


class ActivityChange(Request):
    type: ActivityType = _LEFT_OUT
    description: Text = _LEFT_OUT
    happened_at: AwareDatetime = _LEFT_OUT
    contact_id: RecordId | None = None
    deal_id: RecordId | None = None
    follow_up_date: date | None = None
    follow_up_done: bool = _LEFT_OUT


class Move(Request):
    stage: Stage
    # The deal to go above, or null for the bottom of the column.
    before_id: RecordId | None
