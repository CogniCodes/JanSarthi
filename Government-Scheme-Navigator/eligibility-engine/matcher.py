
import json
from pathlib import Path

from rules import evaluate_all_rules


def load_schemes(file_path):
    """Load schemes from a JSON file."""
    with open(file_path, "r", encoding="utf-8") as file:
        data = json.load(file)

    # Support either a JSON list or {"schemes": [...]}
    if isinstance(data, dict):
        data = data.get("schemes", [])

    if not isinstance(data, list):
        raise ValueError("schemes.json must contain a list of schemes.")

    return data


def check_state(scheme, profile):
    """Check whether a scheme applies in the applicant's state."""
    applicable_states = scheme.get("applicable_states", [])
    applicant_state = profile.get("applicant", {}).get("state")

    if "ALL" in applicable_states:
        return "PASS"

    if not applicant_state:
        return "UNKNOWN"

    normalized_states = [state.strip().casefold() for state in applicable_states]

    return (
        "PASS"
        if applicant_state.strip().casefold() in normalized_states
        else "FAIL"
    )


def match_schemes(schemes, profile):
    """Evaluate all schemes against one applicant profile."""
    recommendations = []

    for scheme in schemes:
        state_status = check_state(scheme, profile)

        if state_status == "FAIL":
            outcome = {
                "status": "not_eligible",
                "reason": "Scheme is not available in the applicant's state.",
                "rule_results": []
            }
        elif state_status == "UNKNOWN":
            outcome = {
                "status": "needs_more_information",
                "reason": "Applicant's state is missing.",
                "rule_results": []
            }
        else:
            outcome = evaluate_all_rules(
                scheme.get("rules", []),
                profile
            )

        recommendations.append({
            "scheme_code": scheme.get("scheme_code"),
            "scheme_name": scheme.get("scheme_name"),
            "description": scheme.get("description"),
            "status": outcome["status"],
            "reason": outcome.get("reason"),
            "passed": outcome.get("passed", 0),
            "failed": outcome.get("failed", 0),
            "unknown": outcome.get("unknown", 0),
            "rule_results": outcome["rule_results"],
            "benefits": scheme.get("benefits", []),
            "documents": scheme.get("documents", []),
            "application_url": scheme.get("application_url"),
            "sources": scheme.get("sources", [])
        })

    # Put potentially eligible schemes first, then those needing verification.
    priority = {
        "potentially_eligible": 0,
        "needs_more_information": 1,
        "not_eligible": 2
    }

    recommendations.sort(
        key=lambda item: priority[item["status"]]
    )

    return recommendations


if __name__ == "__main__":
    project_root = Path(__file__).resolve().parent.parent
    schemes_file = project_root / "data" / "schemes.json"

    schemes = load_schemes(schemes_file)

    sample_profile = {
        "applicant": {
            "age": 25,
            "gender": "female",
            "occupation": "farmer",
            "state": "Madhya Pradesh",
            "land_ownership": "cultivable_land",
            "pregnancy_status": None,
            "social_economic_category": None,
            "social_security_membership": None,
            "crop": None,
            "farming_location": None
        },
        "household": {
            "lpg_connection": "none",
            "economic_status": None
        },
        "verification": {}
    }

    results = match_schemes(schemes, sample_profile)

    for item in results:
        print(
            item["scheme_code"],
            "-",
            item["scheme_name"],
            "-",
            item["status"]
        )
