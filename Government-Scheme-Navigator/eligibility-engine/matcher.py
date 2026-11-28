import json
from pathlib import Path

from profile import annotate_documents, canonical_state, prepare_profile
from rules import evaluate_all_rules, normalize


STATUS_PRIORITY = {
    "potentially_eligible": 0,
    "likely_eligible": 1,
    "needs_user_input": 2,
    "not_eligible": 3,
}


def load_schemes(file_path):
    """Load schemes from a JSON file."""
    with open(file_path, "r", encoding="utf-8") as file:
        data = json.load(file)

    if isinstance(data, dict):
        data = data.get("schemes", [])

    if not isinstance(data, list):
        raise ValueError("schemes.json must contain a list of schemes.")

    return data


def check_state(scheme, profile):
    """Check whether a scheme applies in the household's current or permanent state."""
    applicable_states = scheme.get("applicable_states", [])

    if any(str(state).strip().upper() == "ALL" for state in applicable_states):
        return "PASS"

    applicant_state = profile.get("location", {}).get("state")
    if not applicant_state:
        return "UNKNOWN"

    allowed = {canonical_state(state) for state in applicable_states}
    return "PASS" if canonical_state(applicant_state) in allowed else "FAIL"


def benefit_amount(scheme):
    total = 0
    for benefit in scheme.get("benefits") or []:
        amount = benefit.get("amount")
        if isinstance(amount, (int, float)) and not isinstance(amount, bool):
            total += amount
    return total


def _is_receiving(status):
    text = str(normalize(status) or "").replace("_", " ")
    return text in {"receiving", "currently receiving"}


def _existing_statuses(profile):
    receiving = set()
    statuses = {}
    for item in profile.get("existing_schemes") or []:
        if not isinstance(item, dict) or not item.get("scheme_code"):
            continue
        statuses[item["scheme_code"]] = item.get("status")
        if _is_receiving(item.get("status")):
            receiving.add(item["scheme_code"])
    return receiving, statuses


def _missing_fields(state_status, member_results):
    missing = []
    if state_status == "UNKNOWN":
        missing.append("location.state")

    for member_result in member_results:
        if member_result["status"] == "not_eligible":
            continue
        for rule in member_result["rule_results"]:
            if rule["status"] != "UNKNOWN" or rule.get("source") == "verification":
                continue
            field = rule.get("field")
            if not field:
                continue
            label = f"{member_result['member_id']}:{field}" if member_result.get("member_id") else field
            if label not in missing:
                missing.append(label)
    return missing


def _best_member(member_results):
    return min(
        member_results,
        key=lambda item: (STATUS_PRIORITY[item["status"]], -item["passed"]),
    )


def match_household(schemes, profile):
    """Rank schemes for one household. Does not read or write a database."""
    prepared = prepare_profile(profile)
    members = [member for member in prepared["family"]["members"] if isinstance(member, dict)]
    members_to_score = members or [None]
    receiving, existing_statuses = _existing_statuses(prepared)
    recommendations = []

    for scheme in schemes:
        scheme_code = scheme.get("scheme_code")
        if scheme_code in receiving:
            continue

        state_status = check_state(scheme, prepared)
        member_results = []

        for member in members_to_score:
            outcome = evaluate_all_rules(scheme.get("rules") or [], prepared, member)
            member_results.append({
                "member_id": member.get("member_id") if member else None,
                "member_name": member.get("name") if member else None,
                "status": outcome["status"],
                "reason": outcome["reason"],
                "passed": outcome["passed"],
                "failed": outcome["failed"],
                "unknown": outcome["unknown"],
                "rule_results": outcome["rule_results"],
            })

        best = _best_member(member_results)
        status = best["status"]
        reason = best["reason"]

        if state_status == "FAIL":
            status = "not_eligible"
            reason = "Scheme is not available in the applicant's state."
        elif state_status == "UNKNOWN" and status != "not_eligible":
            status = "needs_user_input"
            reason = "Current or permanent state is missing."

        eligible_members = [
            {
                "member_id": item["member_id"],
                "member_name": item["member_name"],
                "status": item["status"],
            }
            for item in member_results
            if item["status"] in {"potentially_eligible", "likely_eligible"}
            and state_status != "FAIL"
        ]

        recommendation = {
            "scheme_code": scheme_code,
            "scheme_name": scheme.get("scheme_name"),
            "description": scheme.get("description"),
            "status": status,
            "reason": reason,
            "passed": best["passed"],
            "failed": best["failed"],
            "unknown": best["unknown"],
            "rule_results": best["rule_results"],
            "member_results": member_results,
            "eligible_members": eligible_members,
            "missing_fields": _missing_fields(state_status, member_results),
            "benefits": scheme.get("benefits", []),
            "benefit_amount": benefit_amount(scheme),
            "steps": scheme.get("steps", []),
            "documents": annotate_documents(
                scheme.get("documents", []),
                prepared.get("documents") if "documents" in profile else None,
                members,
            ),
            "application_url": scheme.get("application_url"),
            "sources": scheme.get("sources", []),
        }
        if scheme_code in existing_statuses:
            recommendation["existing_status"] = existing_statuses[scheme_code]

        recommendations.append(recommendation)

    recommendations.sort(
        key=lambda item: (
            STATUS_PRIORITY[item["status"]],
            -item["benefit_amount"],
            -item["passed"],
        )
    )
    return recommendations


def match_schemes(schemes, profile):
    """Backward-compatible name for match_household."""
    return match_household(schemes, profile)


if __name__ == "__main__":
    project_root = Path(__file__).resolve().parent.parent
    schemes = load_schemes(project_root / "data" / "schemes.json")

    sample_profile = {
        "family": {
            "members": [
                {
                    "member_id": "head",
                    "name": "Kamla",
                    "relationship": "self",
                    "age": 25,
                    "gender": "female",
                    "occupation": "farmer",
                    "land_ownership": "cultivable_land",
                    "is_head": True,
                    "disability": "no",
                    "income": {"amount": 4000, "period": "monthly", "source": "farming"},
                }
            ]
        },
        "household": {"lpg_connection": "none"},
        "locations": [
            {"type": "current", "state": "Madhya Pradesh", "area_type": "rural"}
        ],
        "documents": {"aadhaar": "yes", "land_records": "no"},
    }

    for item in match_household(schemes, sample_profile):
        print(item["scheme_code"], "-", item["scheme_name"], "-", item["status"])
