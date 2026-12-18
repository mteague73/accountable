import sys
from datetime import date, datetime
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import insert

from accountable import tables
from accountable.app import app
from accountable.config import ROOT
from accountable.database import engine_for, write
from accountable.routes.common import current_time

REAL_DATA = (ROOT / "data").resolve()

# The day and time it is in most tests.
NOW = datetime(2026, 12, 15, 16, 30).astimezone()
TODAY = NOW.date()


def _refuse_real_data(event: str, args: tuple) -> None:
    if event == "sqlite3.connect" and REAL_DATA in Path(str(args[0])).resolve().parents:
        raise RuntimeError("A test tried to open the real data")


sys.addaudithook(_refuse_real_data)


@pytest.fixture(autouse=True)
def database(tmp_path, monkeypatch) -> Path:
    """Where this test's own database is. Nothing is there until something creates it."""
    path = tmp_path / "data" / "accountable.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    return path


@pytest.fixture
def empty_database(database) -> Path:
    database.parent.mkdir(parents=True)
    tables.metadata.create_all(engine_for(database))
    return database


class Add:
    """Puts records straight into the database, with sensible values for whatever isn't given."""

    def __init__(self) -> None:
        self._positions = 0

    def _add(self, table, values: dict) -> int:
        with write() as conn:
            return conn.execute(insert(table).values(created_at=NOW, **values)).inserted_primary_key.id

    def organization(self, name: str = "Vantor Energy", **values) -> int:
        return self._add(tables.organizations, {"name": name, **values})

    def contact(self, name: str = "Joel Vance", **values) -> int:
        return self._add(tables.contacts, {"name": name, "status": "lead", **values})

    def deal(self, name: str = "Field crew phones", **values) -> int:
        self._positions += 1
        if "organization_id" not in values:
            values["organization_id"] = self.organization()
        defaults = {
            "stage": "new",
            "value": 1000,
            "probability": 10,
            "close_date": date(2027, 1, 8),
            "position": self._positions,
        }
        return self._add(tables.deals, {"name": name, **defaults, **values})

    def activity(self, **values) -> int:
        defaults = {"type": "note", "description": "Asked about delivery.", "happened_at": NOW}
        return self._add(tables.activities, {**defaults, **values})

    def stage_change(self, deal_id: int, from_stage: str, to_stage: str, changed_at: datetime = NOW) -> int:
        with write() as conn:
            statement = insert(tables.stage_changes).values(
                deal_id=deal_id, from_stage=from_stage, to_stage=to_stage, changed_at=changed_at
            )
            return conn.execute(statement).inserted_primary_key.id


@pytest.fixture
def add(empty_database) -> Add:
    return Add()


@pytest.fixture
def api(empty_database):
    """The API, with the time fixed at NOW."""
    app.dependency_overrides[current_time] = lambda: NOW
    with TestClient(app, base_url="http://localhost:8000/api") as client:
        yield client
    app.dependency_overrides.clear()
