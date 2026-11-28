import hashlib
import os
import sqlite3
import time
from typing import Dict
from config import settings


def _db_path() -> str:
    path = settings.DATABASE_URL.replace("sqlite:///", "")
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    return path


def _hash_email(email: str) -> str:
    return hashlib.sha256(email.strip().lower().encode("utf-8")).hexdigest()


def init_db() -> None:
    with sqlite3.connect(_db_path()) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS user_sessions (
                telegram_user_id INTEGER PRIMARY KEY,
                verified_email_hash TEXT UNIQUE,
                website_user_id TEXT UNIQUE,
                language TEXT DEFAULT 'en',
                is_linked INTEGER DEFAULT 0,
                session_expires_at REAL DEFAULT 0,
                current_scheme_id TEXT,
                current_step INTEGER DEFAULT 0
            )
            """
        )
        columns = {
            row[1] for row in conn.execute("PRAGMA table_info(user_sessions)").fetchall()
        }
        if "verified_email_hash" not in columns:
            conn.execute(
                "ALTER TABLE user_sessions ADD COLUMN verified_email_hash TEXT UNIQUE"
            )
        conn.commit()


def get_session(telegram_user_id: int) -> Dict:
    init_db()
    with sqlite3.connect(_db_path()) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            "SELECT * FROM user_sessions WHERE telegram_user_id = ?",
            (telegram_user_id,),
        ).fetchone()
        if not row:
            conn.execute(
                "INSERT INTO user_sessions (telegram_user_id) VALUES (?)",
                (telegram_user_id,),
            )
            conn.commit()
            return {
                "telegram_user_id": telegram_user_id,
                "verified_email_hash": None,
                "website_user_id": None,
                "language": "en",
                "is_linked": 0,
                "session_expires_at": 0.0,
                "current_scheme_id": None,
                "current_step": 0,
            }
        data = dict(row)
        # Enforce session expiry automatically
        if data["is_linked"] and time.time() > data["session_expires_at"]:
            conn.execute(
                """
                UPDATE user_sessions
                SET is_linked = 0, session_expires_at = 0
                WHERE telegram_user_id = ?
                """,
                (telegram_user_id,),
            )
            conn.commit()
            data["is_linked"] = 0
        return data


def set_language(telegram_user_id: int, lang: str) -> None:
    get_session(telegram_user_id)
    with sqlite3.connect(_db_path()) as conn:
        conn.execute(
            "UPDATE user_sessions SET language = ? WHERE telegram_user_id = ?",
            (lang, telegram_user_id),
        )
        conn.commit()


def link_user_account(
    telegram_user_id: int,
    verified_email: str,
    website_user_id: str,
    session_ttl: int,
) -> tuple[bool, str]:
    """
    Links Telegram user ID to verified email & website_user_id.
    Prevents one Telegram user from hijacking another user's linked account.
    """
    get_session(telegram_user_id)
    email_hash = _hash_email(verified_email)
    expires_at = time.time() + session_ttl

    with sqlite3.connect(_db_path()) as conn:
        conn.row_factory = sqlite3.Row
        conflict = conn.execute(
            """
            SELECT telegram_user_id FROM user_sessions
            WHERE (verified_email_hash = ? OR website_user_id = ?)
              AND telegram_user_id != ?
              AND is_linked = 1
            """,
            (email_hash, website_user_id, telegram_user_id),
        ).fetchone()
        if conflict:
            return False, "ALREADY_LINKED_OTHER"

        conn.execute(
            """
            UPDATE user_sessions
            SET verified_email_hash = ?,
                website_user_id = ?,
                is_linked = 1,
                session_expires_at = ?
            WHERE telegram_user_id = ?
            """,
            (email_hash, website_user_id, expires_at, telegram_user_id),
        )
        conn.commit()
    return True, "LINKED"


def update_guidance_progress(
    telegram_user_id: int, scheme_id: str, step_index: int
) -> None:
    get_session(telegram_user_id)
    with sqlite3.connect(_db_path()) as conn:
        conn.execute(
            """
            UPDATE user_sessions
            SET current_scheme_id = ?, current_step = ?
            WHERE telegram_user_id = ?
            """,
            (scheme_id, step_index, telegram_user_id),
        )
        conn.commit()