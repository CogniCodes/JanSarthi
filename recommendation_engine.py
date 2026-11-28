"""
Pluggable interface to the AI recommendation model.

CRITICAL boundary: the recommendation model never touches SQLite. It
receives a plain JSON household profile (built by the backend from
normalized tables) and returns a plain JSON list of suggestions. Swap
`generate()` for an HTTP call to an external model service, a local
ML pipeline, or a rules engine — nothing else in the codebase changes.
"""
from typing import Any

MODEL_VERSION = "rules-stub-0.1"


def generate(household_profile: dict[str, Any]) -> list[dict]:
    """
    Input: the JSON produced by recommendations_api.build_recommendation_input()
           — household income, member demographics/caste, documents available,
           assets, loans, and schemes already enrolled. No raw DB rows, no
           connection object, no PII beyond what's needed for matching.

    Output: a list of {scheme_id, confidence_score, rationale} dicts.

    This stub applies a few illustrative rules so the pipeline is runnable
    end-to-end; replace with a real model/service call in production.
    """
    suggestions = []
    income = household_profile.get("total_household_income", 0)
    members = household_profile.get("members", [])
    enrolled_scheme_ids = {s["scheme_id"] for s in household_profile.get("existing_schemes", [])}
    available_schemes = household_profile.get("candidate_schemes", [])

    has_bpl_or_low_income = income < 15000
    has_sc_st_member = any(m.get("caste_category") in ("SC", "ST") for m in members)
    has_senior = any(m.get("age") is not None and m.get("age") >= 60 for m in members)
    no_bank_account_members = [m for m in members if m.get("has_bank_account") == "No"]

    for scheme in available_schemes:
        if scheme["scheme_id"] in enrolled_scheme_ids:
            continue
        score = 0.0
        reasons = []

        if scheme["category"] == "financial_inclusion" and no_bank_account_members:
            score += 0.4
            reasons.append("household has member(s) without a bank account")
        if scheme["category"] == "social_welfare" and has_bpl_or_low_income:
            score += 0.3
            reasons.append("household income is below the low-income threshold")
        if scheme["category"] == "pension" and has_senior:
            score += 0.4
            reasons.append("household has a member aged 60 or above")
        if has_sc_st_member and scheme["category"] in ("education", "social_welfare"):
            score += 0.2
            reasons.append("household includes an SC/ST member")

        if score > 0:
            suggestions.append({
                "scheme_id": scheme["scheme_id"],
                "confidence_score": round(min(score, 1.0), 2),
                "rationale": "; ".join(reasons) if reasons else "General eligibility match",
            })

    suggestions.sort(key=lambda s: s["confidence_score"], reverse=True)
    return suggestions
