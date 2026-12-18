"""Opens the database. Use `read()` to look something up and `write()` to change something."""

import sqlite3
import threading
from collections.abc import Generator
from contextlib import contextmanager
from functools import cache
from pathlib import Path

from sqlalchemy import Connection, Engine, NullPool, create_engine, event

from accountable.config import database_path

_one_change_at_a_time = threading.Lock()


def open_database(path: Path) -> Engine:
    """A way into the database at a path. Each use opens its own connection and closes it afterwards."""
    engine = create_engine(
        f"sqlite:///{path.as_posix()}",
        # Every connection is a real transaction, so a change happens completely or not at all.
        connect_args={"autocommit": False},
        poolclass=NullPool,
    )

    @event.listens_for(engine, "connect")
    def enforce_links(connection: sqlite3.Connection, _record) -> None:
        # SQLite only checks the links between tables when asked to, on every connection.
        connection.setconfig(sqlite3.SQLITE_DBCONFIG_ENABLE_FKEY, True)

    return engine


engine_for = cache(open_database)


@contextmanager
def read() -> Generator[Connection]:
    with engine_for(database_path()).connect() as conn:
        yield conn


@contextmanager
def write() -> Generator[Connection]:
    """Saves everything done inside it when it ends, or nothing at all if something goes wrong.

    Changes wait for each other. Without that, two at once can fail with "database is locked".
    """
    with _one_change_at_a_time, engine_for(database_path()).begin() as conn:
        yield conn
