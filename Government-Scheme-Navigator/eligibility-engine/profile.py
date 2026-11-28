import copy

from rules import member_is_head, to_number


STATE_ALIASES = {
    "mp": "madhya pradesh",
    "m.p.": "madhya pradesh",
    "up": "uttar pradesh",
    "u.p.": "uttar pradesh",
    "mh": "maharashtra",
    "dl": "delhi",
    "nct": "delhi",
    "rj": "rajasthan",
    "gj": "gujarat",
    "ka": "karnataka",
    "tn": "tamil nadu",
    "wb": "west bengal",
    "br": "bihar",
    "pb": "punjab",
    "hr": "haryana",
    "uk": "uttarakhand",
    "hp": "himachal pradesh",
    "jh": "jharkhand",
    "or": "odisha",
    "od": "odisha",
    "cg": "chhattisgarh",
    "ts": "telangana",
    "ap": "andhra pradesh",
    "kl": "kerala",
    "ga": "goa",
    "as": "assam",
}

DOCUMENT_KEYS = (
    ("disability_certificate", ("disability certificate",)),
    ("income_certificate", ("income certificate",)),
    ("caste_certificate", ("caste certificate", "caste")),
    ("domicile_certificate", ("domicile",)),
    ("ration_card", ("ration card",)),
    ("land_records", ("land record", "land ownership")),
    ("aadhaar", ("aadhaar", "aadhar")),
)


def canonical_state(value):
    """Normalize a state name so abbreviations match the catalogue."""
    if not isinstance(value, str) or not value.strip():
        return ""
    text = " ".join(value.strip().casefold().replace("&", " and ").split())
    return STATE_ALIASES.get(text, text)


def _first(*values):
    for value in values:
        if value not in (None, ""):
            return value
    return None


def _location_of_type(locations, kind):
    for location in locations:
        if isinstance(location, dict) and str(location.get("type", "")).strip().casefold() == kind:
            return location
    return {}


def resolve_location(profile):
    """Use the current residence, then the permanent residence."""
    raw_locations = profile.get("locations")
    if isinstance(raw_locations, dict):
        raw_locations = [raw_locations]
    if not isinstance(raw_locations, list):
        raw_locations = []

    legacy = profile.get("location") if isinstance(profile.get("location"), dict) else {}
    applicant = profile.get("applicant") if isinstance(profile.get("applicant"), dict) else {}
    current = _location_of_type(raw_locations, "current")
    permanent = _location_of_type(raw_locations, "permanent")
    workplace = _location_of_type(raw_locations, "workplace")

    return {
        "state": _first(
            current.get("state"),
            permanent.get("state"),
            legacy.get("state"),
            applicant.get("state"),
        ),
        "district": _first(
            current.get("district"),
            permanent.get("district"),
            legacy.get("district"),
        ),
        "area_type": _first(
            current.get("area_type"),
            current.get("rural_or_urban"),
            permanent.get("area_type"),
            permanent.get("rural_or_urban"),
            legacy.get("area_type"),
        ),
        "village_or_town": _first(
            current.get("village_or_town"),
            permanent.get("village_or_town"),
        ),
        "workplace_state": workplace.get("state"),
        "workplace_district": workplace.get("district"),
        "farming_location": _first(
            legacy.get("farming_location"),
            applicant.get("farming_location"),
        ),
    }


def _annual_amount(income):
    amount = to_number(income.get("amount"))
    if amount is None:
        return None
    period = str(income.get("period") or "annual").strip().casefold()
    if period in {"month", "monthly"}:
        return amount * 12
    if period in {"year", "yearly", "annual", "annually"}:
        return amount
    return None


def _normalize_income(member):
    income = dict(member.get("income") or {})
    if income.get("amount") in (None, "") and member.get("income_amount") not in (None, ""):
        income["amount"] = member.get("income_amount")
    if not income.get("period") and member.get("income_period"):
        income["period"] = member.get("income_period")
    if not income.get("source"):
        income["source"] = member.get("income_source") or member.get("source_of_income")
    member["income"] = income


def _set_household_income(household, members):
    """Sum member incomes when every member has an amount. Otherwise keep a provided total."""
    if not members:
        return

    entered = []
    for member in members:
        amount = (member.get("income") or {}).get("amount")
        if amount not in (None, ""):
            entered.append(member)

    if not entered:
        return

    if len(entered) != len(members):
        household["annual_income"] = None
        return

    amounts = [_annual_amount(member.get("income") or {}) for member in members]
    if any(amount is None for amount in amounts):
        household["annual_income"] = None
        return

    household["annual_income"] = sum(amounts)


def _loan_summary(loans):
    types = []
    active = False
    for loan in loans:
        if not isinstance(loan, dict):
            continue
        flag = loan.get("active", "yes")
        if flag is False or str(flag).strip().casefold() in {"no", "false", "n", "0"}:
            continue
        active = True
        if loan.get("loan_type"):
            types.append(loan["loan_type"])
    return {"active": "yes" if active else "no", "types": types}


def prepare_profile(profile):
    """Copy a household profile into the shape the rule engine reads."""
    if not isinstance(profile, dict):
        raise ValueError("profile must be an object.")

    prepared = copy.deepcopy(profile)
    household = prepared.get("household")
    if not isinstance(household, dict):
        household = {}
        prepared["household"] = household

    family = prepared.get("family")
    if not isinstance(family, dict):
        family = {}
        prepared["family"] = family

    members = family.get("members")
    if not isinstance(members, list) or not members:
        applicant = prepared.get("applicant")
        members = [applicant] if isinstance(applicant, dict) else []
        family["members"] = members

    for member in members:
        if isinstance(member, dict):
            _normalize_income(member)

    _set_household_income(household, [member for member in members if isinstance(member, dict)])

    heads = [member for member in members if member_is_head(member, members)]
    household["head_age"] = heads[0].get("age") if heads else None

    prepared["location"] = resolve_location(prepared)

    if isinstance(prepared.get("loans"), list):
        prepared["loan_summary"] = _loan_summary(prepared["loans"])

    return prepared


def document_key(name):
    text = str(name).casefold()
    for key, phrases in DOCUMENT_KEYS:
        if any(phrase in text for phrase in phrases):
            return key
    return None


def annotate_documents(scheme_documents, availability, members):
    """Mark scheme documents the household already has. Leave the list unchanged if unknown."""
    documents = scheme_documents or []
    if not isinstance(availability, dict):
        return [dict(document) for document in documents]

    flags = {}
    for key, value in availability.items():
        if value is True or str(value).strip().casefold() in {"yes", "y", "true"}:
            flags[key] = "yes"
        else:
            flags[key] = "no"

    disability_answers = []
    for member in members:
        if not isinstance(member, dict) or member.get("disability") in (None, ""):
            disability_answers.append(None)
            continue
        value = member.get("disability")
        if value is True or str(value).strip().casefold() in {"yes", "y", "true"}:
            disability_answers.append("yes")
        elif value is False or str(value).strip().casefold() in {"no", "n", "false"}:
            disability_answers.append("no")
        else:
            disability_answers.append(None)

    nobody_disabled = bool(disability_answers) and all(
        answer == "no" for answer in disability_answers
    )

    annotated = []
    for document in documents:
        item = dict(document)
        key = document_key(item.get("name", ""))
        if key == "disability_certificate" and nobody_disabled:
            item["availability"] = "not_required"
        elif key is not None:
            item["availability"] = (
                "already_available" if flags.get(key) == "yes" else "still_required"
            )
        annotated.append(item)
    return annotated
