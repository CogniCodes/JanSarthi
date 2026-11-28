
from rules import evaluate_rule, evaluate_all_rules
from family_matcher import evaluate_family


def test_age_rule_passes():
    rule = {
        "type": "min_age",
        "operator": "greater_than_or_equal",
        "value": "18",
        "description": "Applicant must be at least 18."
    }

    profile = {
        "applicant": {"age": 25}
    }

    assert evaluate_rule(rule, profile)["status"] == "PASS"


def test_age_rule_fails():
    rule = {
        "type": "min_age",
        "operator": "greater_than_or_equal",
        "value": "18"
    }

    profile = {
        "applicant": {"age": 16}
    }

    assert evaluate_rule(rule, profile)["status"] == "FAIL"


def test_missing_age_needs_more_information():
    rule = {
        "type": "min_age",
        "operator": "greater_than_or_equal",
        "value": "18"
    }

    profile = {
        "applicant": {"age": None}
    }

    assert evaluate_rule(rule, profile)["status"] == "UNKNOWN"


def test_official_check_needs_more_information():
    rule = {
        "type": "exclusion_check",
        "operator": "must_pass",
        "value": "official_exclusion_criteria"
    }

    profile = {
        "verification": {
            "official_exclusion_criteria": None
        }
    }

    assert evaluate_rule(rule, profile)["status"] == "UNKNOWN"


def test_any_failed_rule_makes_scheme_not_eligible():
    rules = [
        {
            "type": "min_age",
            "operator": "greater_than_or_equal",
            "value": "18"
        },
        {
            "type": "gender",
            "operator": "equals",
            "value": "female"
        }
    ]

    profile = {
        "applicant": {
            "age": 16,
            "gender": "female"
        }
    }

    outcome = evaluate_all_rules(rules, profile)

    assert outcome["status"] == "not_eligible"


def test_family_matching_evaluates_each_member():
    schemes = [{
        "scheme_code": "ADULT",
        "scheme_name": "Adult scheme",
        "rules": [{
            "type": "min_age",
            "operator": "greater_than_or_equal",
            "value": "18"
        }]
    }]
    profile = {
        "family": {
            "members": [
                {"member_id": "adult-1", "name": "Adult", "age": 25},
                {"member_id": "child-1", "name": "Child", "age": 12}
            ]
        }
    }

    outcome = evaluate_family(schemes, profile)[0]["member_results"]

    assert outcome[0]["member_id"] == "adult-1"
    assert outcome[0]["status"] == "potentially_eligible"
    assert outcome[1]["member_id"] == "child-1"
    assert outcome[1]["status"] == "not_eligible"
