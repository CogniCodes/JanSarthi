"""Load data/schemes.json into the household database catalogue.

The eligibility matcher still reads the JSON file for rules. This copy
exists so recommendations can store a real government_schemes.scheme_id.
"""
import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SCHEMES_FILE = ROOT / "data" / "schemes.json"

CATEGORY_MAP = {
    "agriculture": "agriculture",
    "education": "education",
    "housing": "housing",
    "health": "health",
    "employment": "employment",
    "employment and labour": "employment",
    "livelihood": "employment",
    "women": "social_welfare",
    "women and child welfare": "social_welfare",
    "women and household welfare": "social_welfare",
    "sanitation": "social_welfare",
    "pension": "pension",
    "financial inclusion": "financial_inclusion",
    "financial_inclusion": "financial_inclusion",
    "social welfare": "social_welfare",
    "infrastructure": "other",
}


def _category(value):
    key = str(value or "").strip().casefold()
    return CATEGORY_MAP.get(key, "other")


def _level_and_state(scheme):
    states = scheme.get("applicable_states") or []
    named = [str(state).strip() for state in states if str(state).strip().upper() != "ALL"]
    level = str(scheme.get("government_level") or "").strip().casefold()
    if level.startswith("state") or (named and not any(str(state).strip().upper() == "ALL" for state in states)):
        return "state", named[0] if len(named) == 1 else None
    return "central", None


def _join_text(items, key):
    parts = []
    for item in items or []:
        if isinstance(item, dict) and item.get(key):
            parts.append(str(item[key]).strip())
    return "; ".join(parts) or None


def seed_government_schemes(connection: sqlite3.Connection) -> int:
    """Insert or update one catalogue row per scheme_code. Returns the count."""
    schemes = json.loads(SCHEMES_FILE.read_text(encoding="utf-8"))
    if isinstance(schemes, dict):
        schemes = schemes.get("schemes", [])
    count = 0
    for scheme in schemes:
        code = scheme.get("scheme_code")
        name = scheme.get("scheme_name")
        if not code or not name:
            continue
        scheme_level, state_name = _level_and_state(scheme)
        status = str(scheme.get("scheme_status") or "active").strip().casefold()
        active = 0 if status in {"inactive", "closed", "discontinued"} else 1
        connection.execute(
            """INSERT INTO government_schemes
               (scheme_name, scheme_code, scheme_level, state_name, department, category,
                description, eligibility_summary, benefit_summary, official_url, is_active)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT(scheme_code) DO UPDATE SET
                 scheme_name = excluded.scheme_name,
                 scheme_level = excluded.scheme_level,
                 state_name = excluded.state_name,
                 department = excluded.department,
                 category = excluded.category,
                 description = excluded.description,
                 eligibility_summary = excluded.eligibility_summary,
                 benefit_summary = excluded.benefit_summary,
                 official_url = excluded.official_url,
                 is_active = excluded.is_active,
                 updated_at = datetime('now')""",
            (
                name,
                code,
                scheme_level,
                state_name,
                scheme.get("ministry"),
                _category(scheme.get("category")),
                scheme.get("description"),
                _join_text(scheme.get("rules"), "description"),
                _join_text(scheme.get("benefits"), "description"),
                scheme.get("application_url"),
                active,
            ),
        )
        count += 1
    connection.commit()
    return count
