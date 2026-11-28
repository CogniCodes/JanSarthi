"""
Thin SQLite connection layer.

- One connection per request (Flask `g`), WAL mode for concurrent reads.
- Foreign keys ON for every connection (SQLite defaults this OFF).
- `transaction()` context manager gives callers an explicit BEGIN/COMMIT/
  ROLLBACK block — used for the final household submission and anywhere
  else that writes to more than one table and must be all-or-nothing.
"""
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from flask import g

# JANSARTHI_DB_PATH lets a deployment point SQLite at a persistent volume
# (e.g. Render/Railway/Fly disks are typically mounted at /data) instead
# of the container's ephemeral filesystem. Without it, data is lost on
# every redeploy or restart.
DB_PATH = Path(os.environ.get("JANSARTHI_DB_PATH", str(Path(__file__).parent / "instance" / "jansarthi.db")))
SCHEMA_PATH = Path(__file__).parent / "schema.sql"


def _connect():
    con = sqlite3.connect(DB_PATH, detect_types=sqlite3.PARSE_DECLTYPES)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys = ON")
    con.execute("PRAGMA journal_mode = WAL")
    return con


def get_db():
    if "db" not in g:
        g.db = _connect()
    return g.db


def close_db(_exc=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def ensure_profile_columns(con):
    """Add household answers that older database files do not have yet."""
    household_columns = {row[1] for row in con.execute("PRAGMA table_info(households)")}
    if "lpg_connection" not in household_columns:
        con.execute("ALTER TABLE households ADD COLUMN lpg_connection TEXT")
    if "ration_card_category" not in household_columns:
        con.execute("ALTER TABLE households ADD COLUMN ration_card_category TEXT")
    member_columns = {row[1] for row in con.execute("PRAGMA table_info(family_members)")}
    if "disability_percentage" not in member_columns:
        con.execute("ALTER TABLE family_members ADD COLUMN disability_percentage REAL")
    if "pregnancy_status" not in member_columns:
        con.execute("ALTER TABLE family_members ADD COLUMN pregnancy_status TEXT")
    con.commit()


def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    con = _connect()
    con.executescript(SCHEMA_PATH.read_text())
    con.commit()
    ensure_profile_columns(con)
    from catalogue import seed_government_schemes
    seed_government_schemes(con)
    con.close()


@contextmanager
def transaction():
    """Explicit transaction for multi-table writes.

    Usage:
        with transaction() as db:
            db.execute(...)
            db.execute(...)
    Commits on clean exit, rolls back and re-raises on any exception.
    """
    db = get_db()
    db.execute("BEGIN IMMEDIATE")
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise


def row_to_dict(row):
    return dict(row) if row is not None else None


def rows_to_list(rows):
    return [dict(r) for r in rows]
