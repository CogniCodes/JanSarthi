
import re
from typing import Any


# Maps the "type" in schemes.json to the applicant/household profile field.
# You can add more fields here as your database grows.

FIELD_PATHS = {
    # Individual family member
    "min_age": "age",
    "max_age": "age",
    "gender": "gender",
    "occupation": "occupation",
    "applicant": "occupation",
    "employment_status": "employment_status",
    "pregnancy_status": "pregnancy_status",
    "student_status": "student_status",
    "disability_percentage": "disability_percentage",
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
    "rooms": "household.rooms",
    "electricity": "household.electricity",
    "water": "household.water",
    "household_head_age": "household.head_age",

    # Location
    "state": "location.state",
    "residence": "location.area_type",
    "family_income": "household.annual_income",
    "district": "location.district",
    "area_type": "location.area_type",
    "farming_location": "location.farming_location",
    "workplace_state": "location.workplace_state",

    # Member details collected on the household form
    "relationship": "relationship",
    "marital_status": "marital_status",
    "disability_status": "disability",
    "caste": "social_economic_category",
    "social_category": "social_economic_category",
    "income_source": "income.source",

    # Loans and assets
    "loan_type": "loan_summary.types",
    "loan_active": "loan_summary.active",
    "bicycle": "assets.bicycle",
    "two_wheeler": "assets.two_wheeler",
    "four_wheeler": "assets.four_wheeler",
    "tractor": "assets.tractor",
    "other_assets": "assets.other",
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

    if rule_type == "household_head_age" and member_is_head(member, family_members(profile)):
        return member.get("age")

    # Explicit profile paths are shared across family members.
    if field_path.startswith(
        (
            "household.",
            "location.",
            "verification.",
            "applicant.",
            "assets.",
            "loan_summary.",
            "documents.",
        )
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


RATION_CATEGORIES = {
    "apl": "apl",
    "above poverty line": "apl",
    "bpl": "bpl",
    "below poverty line": "bpl",
    "antyodaya": "antyodaya",
    "aay": "antyodaya",
    "antyodaya anna yojana": "antyodaya",
    "priority household": "priority household",
    "priority_household": "priority household",
    "phh": "priority household",
    "none": "none",
}

YES_NO_TYPES = {
    "disability_status",
    "basic_needs_met",
    "electricity",
    "water",
    "bank_account",
    "bicycle",
    "two_wheeler",
    "four_wheeler",
    "tractor",
    "other_assets",
    "loan_active",
}

SHARED_PROFILE_PREFIXES = (
    "household.",
    "location.",
    "verification.",
    "applicant.",
    "assets.",
    "loan_summary.",
    "documents.",
)


def member_is_head(member, family=None) -> bool:
    """A member is the head when marked, named as head, or is the only member."""
    if not isinstance(member, dict):
        return False

    flag = member.get("is_head")
    if flag is False or normalize(flag) in {"no", "false", "n", "0"}:
        return False
    if flag is True or normalize(flag) in {"yes", "true", "y", "1"}:
        return True

    relationship = normalize(member.get("relationship"))
    if relationship in {"head", "self", "household head", "household_head"}:
        return True

    return bool(family) and len(family) == 1 and family[0] is member


def family_members(profile) -> list:
    family = profile.get("family")
    if isinstance(family, dict) and isinstance(family.get("members"), list):
        return family["members"]
    return []


def canonical_ration(value):
    """Map a ration-card answer onto APL, BPL, Antyodaya, Priority Household, or none."""
    if not isinstance(value, str):
        return None
    return RATION_CATEGORIES.get(value.strip().casefold())


def as_yes_no(value):
    if value is True:
        return "yes"
    if value is False:
        return "no"
    if isinstance(value, str):
        text = value.strip().casefold()
        if text in {"yes", "y", "true"}:
            return "yes"
        if text in {"no", "n", "false"}:
            return "no"
    return None


def result(status: str, rule: dict, reason: str, field=None, source: str = "user") -> dict:
    return {
        "status": status,
        "rule_type": rule.get("type"),
        "operator": rule.get("operator"),
        "description": rule.get("description", ""),
        "reason": reason,
        "field": field,
        "source": source,
    }


def _quantity(value):
    """Turn catalogue phrases such as 8_lakh_per_year into a number."""
    if not isinstance(value, str):
        return value
    text = value.strip().casefold()
    lakh = re.match(r"(\d+(?:\.\d+)?)_lakh", text)
    if lakh:
        return float(lakh.group(1)) * 100000
    years = re.match(r"(\d+(?:\.\d+)?)_years", text)
    if years:
        return float(years.group(1))
    return value


def _as_gender(value):
    if isinstance(value, list):
        return [_as_gender(item) for item in value]
    aliases = {"girl": "female", "woman": "female", "boy": "male", "man": "male"}
    normalized = normalize(value)
    return aliases.get(normalized, value)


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
    expected = _quantity(rule.get("value"))
    operator = {
        "maximum": "less_than_or_equal",
        "minimum": "greater_than_or_equal",
        "at_most": "less_than_or_equal",
        "at_least": "greater_than_or_equal",
    }.get(operator, operator)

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

        verification_field = f"verification.{verification_key}"
        if verified_value is True:
            return result(
                "PASS",
                rule,
                "Condition was verified.",
                verification_field,
                "verification",
            )
        if verified_value is False:
            return result(
                "FAIL",
                rule,
                "Condition was verified and not satisfied.",
                verification_field,
                "verification",
            )

        return result(
            "UNKNOWN",
            rule,
            f"Official verification is required for '{verification_key}'.",
            verification_field,
            "verification",
        )

    if operator not in {
        "equals",
        "must_be",
        "in",
        "greater_than_or_equal",
        "less_than_or_equal",
        "required",
    }:
        return result(
            "UNKNOWN",
            rule,
            f"Catalogue note, not a household question: {rule_type}.",
            field_path,
            "catalogue",
        )

    if not field_path or operator == "required" and not field_path:
        return result(
            "UNKNOWN",
            rule,
            f"Catalogue note, not a household question: {rule_type}.",
            source="catalogue",
        )

    if operator == "required":
        actual = get_rule_value(profile, member, rule_type, rule)
        if actual is None or actual == "" or actual == []:
            return result("UNKNOWN", rule, f"Missing applicant information: {field_path}.", field_path)
        return result("PASS", rule, f"{field_path} was provided.", field_path)

    if rule_type == "household_head_age" and member is not None:
        family = family_members(profile)
        if not member_is_head(member, family):
            if any(member_is_head(person, family) for person in family):
                return result(
                    "FAIL",
                    rule,
                    "Only the household head can meet this rule.",
                    field_path,
                )
            return result(
                "UNKNOWN",
                rule,
                "The household head has not been marked.",
                field_path,
            )

    actual = get_rule_value(profile, member, rule_type, rule)

    if actual is None or actual == "" or actual == []:
        return result(
            "UNKNOWN",
            rule,
            f"Missing applicant information: {field_path}.",
            field_path,
        )

    if rule_type == "ration_card_category":
        actual_ration = canonical_ration(actual) if isinstance(actual, str) else None
        if actual_ration is None:
            return result(
                "UNKNOWN",
                rule,
                "Ration card category must be APL, BPL, Antyodaya, Priority Household, or none.",
                field_path,
            )
        actual = actual_ration
        if isinstance(expected, list):
            expected = [canonical_ration(item) or item for item in expected]
        else:
            expected = canonical_ration(expected) or expected

    if rule_type in YES_NO_TYPES:
        actual = as_yes_no(actual) or actual
        if isinstance(expected, list):
            expected = [as_yes_no(item) or item for item in expected]
        else:
            expected = as_yes_no(expected) or expected

    if rule_type == "gender":
        actual = _as_gender(actual)
        expected = _as_gender(expected)

    if operator in {"equals", "must_be"}:
        passed = values_match(actual, expected)

        if passed:
            return result("PASS", rule, f"{field_path} matches the required value.", field_path)

        return result(
            "FAIL",
            rule,
            f"{field_path} does not match the required value.",
            field_path,
        )

    if operator == "in":
        allowed = expected if isinstance(expected, list) else [expected]
        if values_match(actual, allowed):
            return result("PASS", rule, f"{field_path} is one of the allowed values.", field_path)
        return result(
            "FAIL",
            rule,
            f"{field_path} is not one of the allowed values.",
            field_path,
        )

    if operator == "greater_than_or_equal":
        actual_number = to_number(actual)
        expected_number = to_number(expected)

        if actual_number is None or expected_number is None:
            return result("UNKNOWN", rule, "A valid numeric value is required.", field_path)

        if actual_number >= expected_number:
            return result("PASS", rule, f"{field_path} meets the minimum value.", field_path)

        return result("FAIL", rule, f"{field_path} is below the minimum value.", field_path)

    if operator == "less_than_or_equal":
        actual_number = to_number(actual)
        expected_number = to_number(expected)

        if actual_number is None or expected_number is None:
            return result("UNKNOWN", rule, "A valid numeric value is required.", field_path)

        if actual_number <= expected_number:
            return result("PASS", rule, f"{field_path} is within the allowed limit.", field_path)

        return result("FAIL", rule, f"{field_path} exceeds the allowed limit.", field_path)

    return result("UNKNOWN", rule, "Rule could not be evaluated.", field_path)


def values_match(actual, expected) -> bool:
    """True when any actual value equals the expected value, or any item in an allowed list."""
    actual_values = actual if isinstance(actual, list) else [actual]
    expected_values = expected if isinstance(expected, list) else [expected]
    expected_norm = {normalize(item) for item in expected_values}
    return any(normalize(item) in expected_norm for item in actual_values)


def evaluate_all_rules(rules: list, profile: dict, member: dict = None) -> dict:
    """Evaluate all rules for one scheme."""
    results = [evaluate_rule(rule, profile, member) for rule in rules]
    statuses = [item["status"] for item in results]

    user_unknown = [
        item for item in results
        if item["status"] == "UNKNOWN" and item.get("source") not in {"verification", "catalogue"}
    ]
    failed = [item for item in results if item["status"] == "FAIL"]

    # A confirmed failure means this member does not meet the rules.
    if failed:
        overall_status = "not_eligible"
        reason = failed[0]["reason"]
    elif user_unknown:
        overall_status = "needs_user_input"
        reason = user_unknown[0]["reason"]
    elif "UNKNOWN" in statuses:
        overall_status = "likely_eligible"
        reason = "Eligible on the answers provided. An official check is still pending."
    else:
        overall_status = "potentially_eligible"
        reason = "All provided rules passed."

    return {
        "status": overall_status,
        "reason": reason,
        "member_id": member.get("member_id") if member else None,
        "passed": statuses.count("PASS"),
        "failed": statuses.count("FAIL"),
        "unknown": statuses.count("UNKNOWN"),
        "rule_results": results,
    }
