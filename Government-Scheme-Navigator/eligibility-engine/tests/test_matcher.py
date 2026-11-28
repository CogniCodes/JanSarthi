
from pathlib import Path

from rules import evaluate_rule, evaluate_all_rules
from family_matcher import evaluate_family
from matcher import load_schemes, match_household
from profile import prepare_profile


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


def test_in_operator_accepts_any_listed_occupation():
    rule = {
        "type": "occupation",
        "operator": "in",
        "value": ["farmer", "sharecropper", "tenant_farmer"],
    }
    profile = {"applicant": {"occupation": "sharecropper"}}

    assert evaluate_rule(rule, profile)["status"] == "PASS"


def test_residence_rule_reads_rural_or_urban():
    rule = {"type": "residence", "operator": "equals", "value": "rural"}
    profile = {"location": {"area_type": "rural"}}

    assert evaluate_rule(rule, profile)["status"] == "PASS"


def test_family_income_maximum_reads_lakh_amounts():
    rule = {"type": "family_income", "operator": "maximum", "value": "8_lakh_per_year"}
    profile = {"household": {"annual_income": 900000}}

    assert evaluate_rule(rule, profile)["status"] == "FAIL"


def test_unmapped_catalogue_rule_does_not_block_the_scheme():
    outcome = evaluate_all_rules([
        {"type": "occupation", "operator": "equals", "value": "farmer"},
        {"type": "component", "operator": "in", "value": ["solar_pumps"]},
    ], {"applicant": {"occupation": "farmer"}})

    assert outcome["status"] == "likely_eligible"


def test_girl_matches_female():
    rule = {"type": "gender", "operator": "equals", "value": "girl"}
    profile = {"applicant": {"gender": "female"}}

    assert evaluate_rule(rule, profile)["status"] == "PASS"


def test_applicant_rule_uses_occupation():
    rule = {"type": "applicant", "operator": "equals", "value": "farmer"}
    profile = {"applicant": {"occupation": "farmer"}}

    assert evaluate_rule(rule, profile)["status"] == "PASS"


def test_unknown_ration_card_category_needs_a_recognized_value():
    rule = {
        "type": "ration_card_category",
        "operator": "equals",
        "value": "BPL",
    }
    profile = {"household": {"ration_card_category": "gold card"}}

    assert evaluate_rule(rule, profile)["status"] == "UNKNOWN"


def test_monthly_incomes_are_summed_to_an_annual_total():
    schemes = [{
        "scheme_code": "INCOME",
        "scheme_name": "Income ceiling",
        "applicable_states": ["ALL"],
        "rules": [{
            "type": "household_income",
            "operator": "less_than_or_equal",
            "value": "80000",
        }],
        "benefits": [{"amount": 1000}],
        "documents": [],
    }]
    profile = {
        "family": {
            "members": [
                {"member_id": "a", "income": {"amount": 5000, "period": "monthly", "source": "farming"}},
                {"member_id": "b", "income": {"amount": 10000, "period": "annual", "source": "pension"}},
            ]
        }
    }

    prepared = prepare_profile(profile)
    result = match_household(schemes, profile)[0]

    assert prepared["household"]["annual_income"] == 70000
    assert result["status"] == "potentially_eligible"


def test_incomplete_member_income_is_not_treated_as_a_total():
    schemes = [{
        "scheme_code": "INCOME",
        "scheme_name": "Income ceiling",
        "applicable_states": ["ALL"],
        "rules": [{
            "type": "household_income",
            "operator": "less_than_or_equal",
            "value": "80000",
        }],
        "benefits": [],
        "documents": [],
    }]
    profile = {
        "household": {"annual_income": 10000},
        "family": {
            "members": [
                {"member_id": "a", "income": {"amount": 5000, "period": "monthly"}},
                {"member_id": "b", "name": "Unpaid"},
            ]
        },
    }

    result = match_household(schemes, profile)[0]

    assert result["status"] == "needs_user_input"


def test_household_matches_each_member_and_uses_current_state():
    schemes = [{
        "scheme_code": "ADULT",
        "scheme_name": "Adult scheme",
        "applicable_states": ["Madhya Pradesh"],
        "rules": [{
            "type": "min_age",
            "operator": "greater_than_or_equal",
            "value": "18",
        }],
        "benefits": [{"amount": 500}],
        "documents": [],
    }]
    profile = {
        "family": {
            "members": [
                {"member_id": "adult-1", "name": "Adult", "age": 25, "is_head": True},
                {"member_id": "child-1", "name": "Child", "age": 12},
            ]
        },
        "locations": [
            {"type": "current", "state": "MP", "area_type": "rural"},
            {"type": "permanent", "state": "Kerala"},
        ],
    }

    result = match_household(schemes, profile)[0]

    assert result["status"] == "potentially_eligible"
    assert result["eligible_members"] == [
        {"member_id": "adult-1", "member_name": "Adult", "status": "potentially_eligible"}
    ]
    assert result["member_results"][1]["status"] == "not_eligible"


def test_missing_state_still_reports_other_missing_fields():
    schemes = [{
        "scheme_code": "AGE",
        "scheme_name": "Age scheme",
        "applicable_states": ["Bihar"],
        "rules": [{
            "type": "min_age",
            "operator": "greater_than_or_equal",
            "value": "18",
        }],
        "benefits": [],
        "documents": [],
    }]
    profile = {"family": {"members": [{"member_id": "m1", "name": "A"}]}}

    result = match_household(schemes, profile)[0]

    assert result["status"] == "needs_user_input"
    assert "location.state" in result["missing_fields"]
    assert "m1:age" in result["missing_fields"]
    assert result["rule_results"]


def test_senior_scheme_uses_the_household_head_age():
    schemes = [{
        "scheme_code": "SENIOR",
        "scheme_name": "Head age scheme",
        "applicable_states": ["ALL"],
        "rules": [{
            "type": "household_head_age",
            "operator": "greater_than_or_equal",
            "value": "60",
        }],
        "benefits": [],
        "documents": [],
    }]
    profile = {
        "family": {
            "members": [
                {"member_id": "head", "name": "Head", "age": 65, "relationship": "head"},
                {"member_id": "child", "name": "Child", "age": 10, "relationship": "daughter"},
            ]
        }
    }

    result = match_household(schemes, profile)[0]

    assert result["status"] == "potentially_eligible"
    assert [member["member_id"] for member in result["eligible_members"]] == ["head"]


def test_loan_asset_and_home_fields_are_readable():
    schemes = [{
        "scheme_code": "HOME",
        "scheme_name": "Home and loan",
        "applicable_states": ["ALL"],
        "rules": [
            {"type": "electricity", "operator": "equals", "value": "yes"},
            {"type": "rooms", "operator": "greater_than_or_equal", "value": "1"},
            {"type": "loan_type", "operator": "in", "value": ["agriculture", "housing"]},
            {"type": "tractor", "operator": "equals", "value": "yes"},
            {"type": "marital_status", "operator": "equals", "value": "married"},
        ],
        "benefits": [],
        "documents": [],
    }]
    profile = {
        "household": {"electricity": "yes", "water": "yes", "rooms": 2},
        "assets": {"tractor": "yes", "bicycle": "no"},
        "loans": [{"active": "yes", "loan_type": "agriculture"}],
        "family": {
            "members": [{
                "member_id": "m1",
                "marital_status": "married",
                "is_head": True,
            }]
        },
    }

    assert match_household(schemes, profile)[0]["status"] == "potentially_eligible"


def test_higher_benefit_ranks_first_within_the_same_status():
    schemes = [
        {
            "scheme_code": "SMALL",
            "scheme_name": "Small benefit",
            "applicable_states": ["ALL"],
            "rules": [],
            "benefits": [{"amount": 1000}],
            "documents": [],
        },
        {
            "scheme_code": "LARGE",
            "scheme_name": "Large benefit",
            "applicable_states": ["ALL"],
            "rules": [],
            "benefits": [{"amount": 5000}],
            "documents": [],
        },
    ]

    ranked = match_household(schemes, {"applicant": {"age": 30, "state": "Bihar"}})

    assert [item["scheme_code"] for item in ranked] == ["LARGE", "SMALL"]


def test_catalogue_farmer_is_likely_eligible_and_skips_a_benefit_already_received():
    schemes = load_schemes(
        Path(__file__).resolve().parents[2] / "data" / "schemes.json"
    )
    profile = {
        "family": {
            "members": [{
                "member_id": "head",
                "name": "Kamla",
                "age": 25,
                "gender": "female",
                "occupation": "farmer",
                "land_ownership": "cultivable_land",
                "is_head": True,
                "disability": "no",
            }]
        },
        "household": {"lpg_connection": "none"},
        "locations": [{"type": "current", "state": "Madhya Pradesh"}],
        "documents": {
            "aadhaar": "yes",
            "land_records": "no",
            "disability_certificate": "no",
        },
        "existing_schemes": [{"scheme_code": "PMUY", "status": "receiving"}],
    }

    results = {item["scheme_code"]: item for item in match_household(schemes, profile)}

    assert "PMUY" not in results
    assert results["PMKISAN"]["status"] == "likely_eligible"
    assert results["ESHRAM"]["status"] == "not_eligible"
    documents = {item["name"]: item for item in results["PMKISAN"]["documents"]}
    assert documents["Aadhaar Card"]["availability"] == "already_available"
    assert documents["Land Ownership Records"]["availability"] == "still_required"
    assert "availability" not in documents["Bank Account Details"]


def test_disability_certificate_is_not_required_when_nobody_is_disabled():
    schemes = [{
        "scheme_code": "DOC",
        "scheme_name": "Document scheme",
        "applicable_states": ["ALL"],
        "rules": [],
        "benefits": [],
        "documents": [{"name": "Disability Certificate", "mandatory": 1}],
    }]
    profile = {
        "documents": {"disability_certificate": "no"},
        "family": {"members": [{"member_id": "m1", "disability": "no", "is_head": True}]},
    }

    document = match_household(schemes, profile)[0]["documents"][0]

    assert document["availability"] == "not_required"
