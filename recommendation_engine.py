"""
Rules-engine boundary.

The matcher never opens SQLite. This module loads the scheme catalogue
from data/schemes.json, scores the household JSON built by the backend,
and returns plain suggestion dicts.
"""
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent
ENGINE_DIR = ROOT / "Government-Scheme-Navigator" / "eligibility-engine"
SCHEMES_FILE = ROOT / "data" / "schemes.json"

if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))

from matcher import load_schemes, match_household  # noqa: E402

MODEL_VERSION = "eligibility-rules-1"

STATUS_SCORE = {
    "potentially_eligible": 0.9,
    "likely_eligible": 0.75,
    "needs_user_input": 0.45,
}


def score_profile(household_profile: dict[str, Any]) -> list[dict]:
    """Return the matcher's ranked scheme list for one household profile."""
    profile = {
        key: value
        for key, value in household_profile.items()
        if key != "scheme_ids_by_code"
    }
    return match_household(load_schemes(SCHEMES_FILE), profile)


def generate(household_profile: dict[str, Any]) -> list[dict]:
    """Score one household. Skip schemes the rules mark not eligible."""
    scheme_ids = household_profile.get("scheme_ids_by_code") or {}
    suggestions = []

    for item in score_profile(household_profile):
        score = STATUS_SCORE.get(item["status"])
        if score is None:
            continue
        scheme_id = scheme_ids.get(item.get("scheme_code"))
        if scheme_id is None and item.get("scheme_name"):
            scheme_id = scheme_ids.get(item["scheme_name"].casefold())
        member_id = None
        for member in item.get("eligible_members") or []:
            if isinstance(member.get("member_id"), int):
                member_id = member["member_id"]
                break
        suggestions.append({
            "scheme_id": scheme_id,
            "scheme_code": item.get("scheme_code"),
            "member_id": member_id,
            "confidence_score": score,
            "rationale": f"{item.get('scheme_name')}: {item.get('reason')}",
        })

    suggestions.sort(key=lambda row: row["confidence_score"], reverse=True)
    return suggestions
