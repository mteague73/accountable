"""Creates the database the first time, and puts the sample data back when asked.

`python -m accountable.reset --if-missing` is what `npm run dev` uses, and without it, `npm run seed`.
"""

import argparse
import os
import sqlite3
import sys
from collections.abc import Callable, Sequence
from contextlib import closing
from datetime import datetime
from pathlib import Path

from sqlalchemy import Connection, Row, insert, select
from sqlalchemy.exc import SQLAlchemyError

from accountable import sample_data
from accountable.config import database_path
from accountable.database import open_database
from accountable.tables import metadata

QUESTION = (
    "This replaces everything in Accountable with the sample data.\n"
    "A copy of what's there now is saved first.\n"
    "Type yes to go ahead: "
)


class CopyFailed(Exception):
    pass


def build_sample_database(path: Path, now: datetime) -> None:
    """Makes a new database file with the sample data, replacing a half-made one from an earlier try."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.unlink(missing_ok=True)
    with open_database(path).begin() as conn:
        metadata.create_all(conn)
        rows = sample_data.build(now)
        for table in metadata.sorted_tables:
            conn.execute(insert(table), rows[table.name])


def working_file(live: Path) -> Path:
    return live.with_name(f"{live.name}.new")


def create_if_missing(live: Path, now: datetime) -> bool:
    """Creates the database if there isn't one. An empty one is left alone, because someone emptied it.

    It's made under another name and renamed when complete, so an interrupted start can't leave half of it.
    """
    if live.exists():
        return False
    new = working_file(live)
    build_sample_database(new, now)
    os.replace(new, live)
    return True


def everything_in(conn: Connection) -> dict[str, Sequence[Row]]:
    return {table.name: conn.execute(select(table).order_by(table.c.id)).all() for table in metadata.sorted_tables}


def save_copy(live: Path, now: datetime) -> Path:
    """Copies the database to the backups folder, then checks that the copy has everything in it."""
    name = f"{live.stem}-{now:%Y-%m-%d-%H%M%S}"
    copy = live.parent / "backups" / f"{name}.db"
    try:
        copy.parent.mkdir(parents=True, exist_ok=True)
        number = 1
        while copy.exists():
            number += 1
            copy = copy.with_name(f"{name}-{number}.db")
        # One transaction for all of this, so the data can't change between copying and checking.
        with open_database(live).connect() as conn:
            original = everything_in(conn)
            with closing(sqlite3.connect(copy)) as target:
                source = conn.connection.driver_connection
                assert source is not None, "An open connection always has one"
                source.backup(target)
            with open_database(copy).connect() as copied:
                if everything_in(copied) != original:
                    raise CopyFailed("The copy doesn't match the original.")
    except (OSError, sqlite3.Error, SQLAlchemyError) as error:
        raise CopyFailed(str(error)) from error
    return copy


def reset(live: Path, now: datetime, ask: Callable[[str], str]) -> int:
    """Puts the sample data back. Returns 0 if it did, or 1 if nothing was changed."""
    if create_if_missing(live, now):
        print("There was no data yet, so Accountable now has the sample data.")
        return 0

    if ask(QUESTION).strip().lower() not in ("y", "yes"):
        print("Nothing was changed.")
        return 1

    try:
        copy = save_copy(live, now)
    except CopyFailed as error:
        print(f"A copy of your data couldn't be saved, so nothing was changed.\n{error}")
        return 1
    print(f"Your data was copied to {copy}")

    new = working_file(live)
    build_sample_database(new, now)
    # SQLite's own copying, rather than replacing the file, so it's safe while the app is running.
    with closing(sqlite3.connect(new)) as source, closing(sqlite3.connect(live)) as target:
        source.backup(target)
    new.unlink()
    print("Accountable has the sample data again. If it's open in a browser, refresh the page.")
    return 0


def answer(question: str) -> str:
    try:
        return input(question)
    except EOFError:
        # Nobody is there to answer, so treat it as a no.
        print()
        return ""


def main() -> int:
    parser = argparse.ArgumentParser(prog="npm run seed", description="Puts Accountable's sample data back.")
    parser.add_argument("--if-missing", action="store_true", help="only create the database if there isn't one")
    options = parser.parse_args()
    live, now = database_path(), datetime.now()
    if options.if_missing:
        if create_if_missing(live, now):
            print("Created the database, with sample data in it.")
        return 0
    return reset(live, now, answer)


if __name__ == "__main__":
    sys.exit(main())
