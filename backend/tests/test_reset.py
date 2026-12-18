from datetime import datetime

import pytest
from sqlalchemy import delete, func, insert, select, update

from accountable import reset, sample_data
from accountable.database import open_database, read, write
from accountable.tables import activities, contacts, deals, metadata, organizations

NOW = datetime(2026, 12, 15, 16, 30, 5)


def yes(_question: str) -> str:
    return "yes"


def counts(path) -> dict[str, int]:
    with open_database(path).connect() as conn:
        return {t.name: conn.execute(select(func.count()).select_from(t)).scalar_one() for t in metadata.sorted_tables}


SAMPLE = {"organizations": 15, "contacts": 50, "deals": 40, "activities": 120}


def has_sample_data(path) -> bool:
    return {table: number for table, number in counts(path).items() if table in SAMPLE} == SAMPLE


@pytest.fixture
def with_a_change(database):
    """The sample data, after someone renamed an organization."""
    reset.create_if_missing(database, NOW)
    with write() as conn:
        conn.execute(update(organizations).where(organizations.c.id == 1).values(name="Renamed by hand"))
    return database


def first_name(path) -> str:
    with open_database(path).connect() as conn:
        return conn.execute(select(organizations.c.name).where(organizations.c.id == 1)).scalar_one()


def test_the_first_start_creates_the_sample_data(database):
    assert reset.create_if_missing(database, NOW)
    assert has_sample_data(database)
    assert [file.name for file in database.parent.iterdir()] == ["accountable.db"]


def test_an_interrupted_first_start_can_be_repeated(database, monkeypatch):
    real = sample_data.build

    def stops_halfway(now):
        rows = real(now)
        rows["deals"][20]["organization_id"] = 999
        return rows

    monkeypatch.setattr(sample_data, "build", stops_halfway)
    with pytest.raises(Exception, match="FOREIGN KEY"):
        reset.create_if_missing(database, NOW)
    assert not database.exists()

    monkeypatch.setattr(sample_data, "build", real)
    reset.working_file(database).write_bytes(b"half a file")
    assert reset.create_if_missing(database, NOW)
    assert has_sample_data(database)


def test_later_starts_change_nothing(with_a_change):
    assert not reset.create_if_missing(with_a_change, NOW)
    assert first_name(with_a_change) == "Renamed by hand"


def test_an_empty_database_stays_empty(with_a_change):
    with write() as conn:
        for table in (activities, deals, contacts, organizations):
            conn.execute(delete(table))
    assert not reset.create_if_missing(with_a_change, NOW)
    assert set(counts(with_a_change).values()) == {0}


@pytest.mark.parametrize("answer", ["no", "", "n", "yes please do not"])
def test_anything_but_yes_changes_nothing(with_a_change, answer, capsys):
    assert reset.reset(with_a_change, NOW, lambda _: answer) == 1
    assert first_name(with_a_change) == "Renamed by hand"
    assert not (with_a_change.parent / "backups").exists()
    assert "Nothing was changed" in capsys.readouterr().out


def test_yes_brings_back_the_sample_data_and_keeps_a_copy(with_a_change, capsys):
    assert reset.reset(with_a_change, NOW, yes) == 0
    assert has_sample_data(with_a_change)
    assert first_name(with_a_change) == "Larkfield Logistics"
    copy = with_a_change.parent / "backups" / "accountable-2026-12-15-163005.db"
    assert first_name(copy) == "Renamed by hand"
    assert has_sample_data(copy)
    assert str(copy) in capsys.readouterr().out
    assert not reset.working_file(with_a_change).exists()


def test_two_resets_in_the_same_second_keep_both_copies(with_a_change):
    reset.reset(with_a_change, NOW, yes)
    reset.reset(with_a_change, NOW, yes)
    copies = sorted((with_a_change.parent / "backups").iterdir(), key=lambda path: len(path.name))
    assert [first_name(copy) for copy in copies] == ["Renamed by hand", "Larkfield Logistics"]


def test_if_the_copy_cannot_be_saved_nothing_changes(with_a_change, capsys):
    # A file where the folder should be, so the folder can't be made.
    (with_a_change.parent / "backups").write_text("in the way")
    assert reset.reset(with_a_change, NOW, yes) == 1
    assert first_name(with_a_change) == "Renamed by hand"
    assert "couldn't be saved, so nothing was changed" in capsys.readouterr().out


def test_if_the_copy_does_not_match_nothing_changes(with_a_change, monkeypatch, capsys):
    real = reset.everything_in
    answers = iter([True, False])
    monkeypatch.setattr(reset, "everything_in", lambda conn: real(conn) if next(answers) else {})
    assert reset.reset(with_a_change, NOW, yes) == 1
    assert first_name(with_a_change) == "Renamed by hand"
    assert "doesn't match" in capsys.readouterr().out


def test_if_the_sample_data_cannot_be_made_nothing_changes(with_a_change, monkeypatch):
    def broken(now):
        raise RuntimeError("no sample data")

    monkeypatch.setattr(sample_data, "build", broken)
    with pytest.raises(RuntimeError):
        reset.reset(with_a_change, NOW, yes)
    assert first_name(with_a_change) == "Renamed by hand"


def test_it_works_while_the_app_has_the_database_open(with_a_change):
    with open_database(with_a_change).connect() as already_open:
        # Nothing has been read yet, so this is an app between requests.
        assert reset.reset(with_a_change, NOW, yes) == 0
        name = already_open.execute(select(organizations.c.name).where(organizations.c.id == 1)).scalar_one()
        assert name == "Larkfield Logistics"
    with read() as conn:
        assert conn.execute(select(func.count()).select_from(deals)).scalar_one() == 40


def test_records_added_after_a_reset_get_new_numbers(with_a_change):
    reset.reset(with_a_change, NOW, yes)
    with write() as conn:
        added = conn.execute(insert(organizations).values(name="New", created_at=NOW.astimezone()))
        assert added.inserted_primary_key.id == 16


def test_with_no_database_it_makes_one_without_asking(database):
    def unexpected(_question):
        raise AssertionError("There was nothing to ask about")

    assert reset.reset(database, NOW, unexpected) == 0
    assert has_sample_data(database)
