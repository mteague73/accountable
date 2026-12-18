"""Where the database is and which ports to use. The defaults can be changed with environment variables."""

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def database_path() -> Path:
    return Path(os.environ.get("ACCOUNTABLE_DB") or ROOT / "data" / "accountable.db")


def api_port() -> int:
    return int(os.environ.get("ACCOUNTABLE_API_PORT") or 8000)


def web_port() -> int:
    return int(os.environ.get("ACCOUNTABLE_WEB_PORT") or 5173)
