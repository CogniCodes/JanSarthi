
from typing import Any


# Maps the "type" in schemes.json to the applicant/household profile field.
# You can add more fields here as your database grows.

FIELD_PATHS = {
    # Individual family member
    "min_age": "age",
    "max_age": "age",
    "gender": "gender",
    "occupation": "occupation",
    "employment_status": "employment_status",
    "pregnancy_status": "pregnancy_status",
    "student_status": "student_status",
    "disability_percentage": "disability.percentage",
    "bank_account": "bank_account_available",
    "social_security_membership": "social_security_membership",
    "social_economic_category": "social_economic_category",
    "land_ownership": "land_ownership",
    "crop": "crop",

    # Household
    "household_income": "household.annual_income",
    "economic_status": "household.economic_status",
    "house_type": "household.house_type",
    "house_ownership": "household.house_ownership",
    "ration_card_category": "household.ration_card_category",
    "landholding_acres": "household.landholding_acres",
    "household_lpg_connection": "household.lpg_connection",
    "basic_needs_met": "household.basic_needs_met",

    # Location
    "state": "location.state",
    "district": "location.district",
    "area_type": "location.area_type",
    "farming_location": "location.farming_location",
}



def get_nested_value(data: dict, path: str) -> Any:
    """Read a value such as applicant.age from a nested dictionary."""
    current = data

    for part in path.split("."):
        if not isinstance(current, dict) or part not in current:
            return None
        current = current[part]

    return current



def get_rule_value(profile, member, rule_type, rule):
    """
    Get a rule's actual value from the selected member,
    household, or location.

    A custom field path in the scheme rule takes priority.
    """

    field_path = rule.get("field") or FIELD_PATHS.get(rule_type)

    if not field_path:
        return None

    # Explicit profile paths are shared across family members.
    if field_path.startswith(
        ("household.", "location.", "verification.", "applicant.")
    ):
        return get_nested_value(profile, field_path)

    if member is not None:
        return get_nested_value(member, field_path)

    applicant = profile.get("applicant")
    if isinstance(applicant, dict):
        return get_nested_value(applicant, field_path)

    return get_nested_value(profile, field_path)



def normalize(value: Any) -> Any:
    """Normalize strings for case-insensitive comparisons."""
    if isinstance(value, str):
        return value.strip().casefold()
    return value


def to_number(value: Any):
    """Convert numeric strings to numbers; return None if conversion fails."""
    if value is None or isinstance(value, bool):
        return None

    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def result(status: str, rule: dict, reason: str) -> dict:
    return {
        "status": status,
        "rule_type": rule.get("type"),
        "operator": rule.get("operator"),
        "description": rule.get("description", ""),
        "reason": reason,
    }


def evaluate_rule(rule: dict, profile: dict, member: dict = None) -> dict:
    """
    Evaluate one scheme rule.

    Returns:
        PASS    - rule is satisfied
        FAIL    - rule is not satisfied
        UNKNOWN - information is missing or needs official verification
    """
    rule_type = rule.get("type")
    operator = rule.get("operator")
    expected = rule.get("value")

    # A rule may provide its own field path. Otherwise use FIELD_PATHS.
    field_path = rule.get("field") or FIELD_PATHS.get(rule_type)

    if not rule_type or not operator:
        return result("UNKNOWN", rule, "Rule is missing its type or operator.")

    # These operators need a verified result from an official source or
    # a trusted verification service. Their values are lookup keys,
    # not literal answers supplied by the applicant.
    verification_operators = {
        "must_pass",
        "must_be_notified",
        "must_match",
        "must_match_one",
        "must_not_have",
    }

    if operator in verification_operators:
        verification_key = str(expected)
        verified_value = get_nested_value(
            profile, f"verification.{verification_key}"
        )

        if verified_value is True:
            return result("PASS", rule, "Condition was verified.")
        if verified_value is False:
            return result("FAIL", rule, "Condition was verified and not satisfied.")

        return result(
            "UNKNOWN",
            rule,
            f"Official verification is required for '{verification_key}'.",
        )

    # For ordinary comparisons, find the applicant's answer.
    if operator not in {
        "equals",
        "must_be",
        "greater_than_or_equal",
        "less_than_or_equal",
    }:
        return result("UNKNOWN", rule, f"Unsupported operator: {operator}")

    if not field_path:
        return result(
            "UNKNOWN",
            rule,
            f"No profile field mapping exists for rule type '{rule_type}'.",
        )

    actual = get_rule_value(profile, member, rule_type, rule)

    if actual is None or actual == "":
        return result(
            "UNKNOWN",
            rule,
            f"Missing applicant information: {field_path}.",
        )

    if operator in {"equals", "must_be"}:
        passed = normalize(actual) == normalize(expected)

        if passed:
            return result("PASS", rule, f"{field_path} matches the required value.")

        return result(
            "FAIL",
            rule,
            f"{field_path} does not match the required value.",
        )

    if operator == "greater_than_or_equal":
        actual_number = to_number(actual)
        expected_number = to_number(expected)

        if actual_number is None or expected_number is None:
            return result("UNKNOWN", rule, "A valid numeric value is required.")

        if actual_number >= expected_number:
            return result("PASS", rule, f"{field_path} meets the minimum value.")

        return result("FAIL", rule, f"{field_path} is below the minimum value.")

    if operator == "less_than_or_equal":
        actual_number = to_number(actual)
        expected_number = to_number(expected)

        if actual_number is None or expected_number is None:
            return result("UNKNOWN", rule, "A valid numeric value is required.")

        if actual_number <= expected_number:
            return result("PASS", rule, f"{field_path} is within the allowed limit.")

        return result("FAIL", rule, f"{field_path} exceeds the allowed limit.")

    return result("UNKNOWN", rule, "Rule could not be evaluated.")


def evaluate_all_rules(rules: list, profile: dict, member: dict = None) -> dict:
    """Evaluate all rules for one scheme."""
    results = [evaluate_rule(rule, profile, member) for rule in rules]

    statuses = [item["status"] for item in results]

    # A confirmed failure means the applicant does not meet the rules.
    if "FAIL" in statuses:
        overall_status = "not_eligible"
    elif "UNKNOWN" in statuses:
        overall_status = "needs_more_information"
    else:
        overall_status = "potentially_eligible"

    return {
        "status": overall_status,
        "member_id": member.get("member_id") if member else None,
        "passed": statuses.count("PASS"),
        "failed": statuses.count("FAIL"),
        "unknown": statuses.count("UNKNOWN"),
        "rule_results": results,
    }
