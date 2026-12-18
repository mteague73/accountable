"""The five tables. The database itself enforces the links between them and the allowed values."""

from datetime import UTC, datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    TypeDecorator,
    func,
    or_,
)

from accountable.rules import ACTIVITY_TYPES, STAGES, STATUSES, VALUE_LIMIT

metadata = MetaData()


class UtcDateTime(TypeDecorator):
    """A moment in time, stored in UTC. SQLite has no time zones, so they're taken off and put back here."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect) -> datetime | None:
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError("A time needs a time zone")
        return value.astimezone(UTC).replace(tzinfo=None)

    def process_result_value(self, value: datetime | None, dialect) -> datetime | None:
        return None if value is None else value.replace(tzinfo=UTC)


def one_of(values: tuple[str, ...], name: str) -> Enum:
    return Enum(*values, name=name, native_enum=False, create_constraint=True, validate_strings=True)


def id_column() -> Column:
    return Column("id", Integer, primary_key=True)


def name_column() -> Column:
    return Column("name", String, nullable=False)


def created_at_column() -> Column:
    return Column("created_at", UtcDateTime, nullable=False)


# sqlite_autoincrement means the number of a deleted record is never used again. Otherwise an old
# bookmark could open the wrong record.

organizations = Table(
    "organizations",
    metadata,
    id_column(),
    name_column(),
    Column("website", String),
    Column("industry", String),
    Column("notes", String),
    created_at_column(),
    sqlite_autoincrement=True,
)
organizations.append_constraint(CheckConstraint(func.trim(organizations.c.name) != "", name="organization_has_name"))

contacts = Table(
    "contacts",
    metadata,
    id_column(),
    name_column(),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("organization_id", ForeignKey("organizations.id", ondelete="SET NULL"), index=True),
    Column("status", one_of(STATUSES, "contact_status"), nullable=False),
    created_at_column(),
    sqlite_autoincrement=True,
)
contacts.append_constraint(CheckConstraint(func.trim(contacts.c.name) != "", name="contact_has_name"))

deals = Table(
    "deals",
    metadata,
    id_column(),
    name_column(),
    Column("organization_id", ForeignKey("organizations.id", ondelete="RESTRICT"), nullable=False, index=True),
    Column("contact_id", ForeignKey("contacts.id", ondelete="SET NULL"), index=True),
    Column("stage", one_of(STAGES, "deal_stage"), nullable=False, index=True),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date, nullable=False),
    Column("position", Integer, nullable=False),
    created_at_column(),
    sqlite_autoincrement=True,
)
deals.append_constraint(CheckConstraint(func.trim(deals.c.name) != "", name="deal_has_name"))
deals.append_constraint(CheckConstraint(deals.c.value.between(0, VALUE_LIMIT - 1), name="deal_value_in_range"))
deals.append_constraint(CheckConstraint(deals.c.probability.between(0, 100), name="deal_probability_in_range"))

activities = Table(
    "activities",
    metadata,
    id_column(),
    Column("type", one_of(ACTIVITY_TYPES, "activity_type"), nullable=False),
    Column("description", String, nullable=False),
    Column("happened_at", UtcDateTime, nullable=False, index=True),
    Column("contact_id", ForeignKey("contacts.id", ondelete="SET NULL"), index=True),
    Column("deal_id", ForeignKey("deals.id", ondelete="SET NULL"), index=True),
    Column("follow_up_date", Date, index=True),
    Column("follow_up_done", Boolean, nullable=False, default=False),
    created_at_column(),
    sqlite_autoincrement=True,
)
activities.append_constraint(
    CheckConstraint(
        or_(activities.c.contact_id.is_not(None), activities.c.deal_id.is_not(None)),
        name="activity_has_contact_or_deal",
    )
)

stage_changes = Table(
    "stage_changes",
    metadata,
    id_column(),
    Column("deal_id", ForeignKey("deals.id", ondelete="CASCADE"), nullable=False, index=True),
    Column("from_stage", one_of(STAGES, "stage_change_from"), nullable=False),
    Column("to_stage", one_of(STAGES, "stage_change_to"), nullable=False),
    Column("changed_at", UtcDateTime, nullable=False, index=True),
    sqlite_autoincrement=True,
)
