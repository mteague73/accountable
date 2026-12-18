from concurrent.futures import ThreadPoolExecutor

import pytest
from sqlalchemy import func, insert, select, update

from accountable import tables
from accountable.config import ROOT
from accountable.database import open_database, read, write


def count(table) -> int:
    with read() as conn:
        return conn.execute(select(func.count()).select_from(table)).scalar_one()


def test_a_failure_partway_through_undoes_everything(add):
    organization = add.organization("Larkfield Logistics")
    with pytest.raises(RuntimeError, match="power cut"), write() as conn:
        conn.execute(update(tables.organizations).values(name="Changed"))
        conn.execute(insert(tables.contacts).values(name="New", status="lead", created_at=func.now()))
        raise RuntimeError("power cut")
    with read() as conn:
        assert conn.execute(select(tables.organizations.c.id, tables.organizations.c.name)).all() == [
            (organization, "Larkfield Logistics")
        ]
    assert count(tables.contacts) == 0


def test_twenty_changes_at_once_all_succeed(add):
    deal = add.deal(value=0)

    def add_one(_) -> None:
        with write() as conn:
            value = conn.execute(select(tables.deals.c.value).where(tables.deals.c.id == deal)).scalar_one()
            conn.execute(update(tables.deals).values(value=value + 1))

    with ThreadPoolExecutor(max_workers=20) as pool:
        list(pool.map(add_one, range(20)))
    with read() as conn:
        assert conn.execute(select(tables.deals.c.value)).scalar_one() == 20


def test_tests_cannot_open_the_real_data():
    with pytest.raises(RuntimeError, match="real data"):
        open_database(ROOT / "data" / "accountable.db").connect()
