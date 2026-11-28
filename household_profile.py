"""Turn the normalized household tables into the JSON the rules engine reads.

This module only reads SQLite. It does not score schemes.
"""
import datetime

from db import rows_to_list


def _age_from_dob(dob):
    if not dob:
        return None
    try:
        birth = datetime.date.fromisoformat(dob)
    except ValueError:
        return None
    today = datetime.date.today()
    return today.year - birth.year - ((today.month, today.day) < (birth.month, birth.day))


def _yes_no(value):
    return "yes" if str(value).strip().casefold() in {"yes", "y", "true", "1"} else "no"


def build_engine_profile(db, household_id: int) -> dict:
    """Profile shape expected by eligibility-engine match_household."""
    members = []
    member_rows = rows_to_list(db.execute(
        """SELECT member_id, full_name, relation_to_head, gender, date_of_birth,
                  marital_status, caste_category, is_disabled, is_head_of_family,
                  disability_percentage, pregnancy_status
           FROM family_members WHERE household_id = ?""",
        (household_id,),
    ).fetchall())

    for member in member_rows:
        income = db.execute(
            """SELECT occupation_type, monthly_income FROM member_income
               WHERE member_id = ?
               ORDER BY CASE income_source WHEN 'primary' THEN 0 ELSE 1 END
               LIMIT 1""",
            (member["member_id"],),
        ).fetchone()
        access = db.execute(
            "SELECT has_bank_account FROM member_financial_access WHERE member_id = ?",
            (member["member_id"],),
        ).fetchone()
        built = {
            "member_id": member["member_id"],
            "name": member["full_name"],
            "relationship": member["relation_to_head"],
            "age": _age_from_dob(member["date_of_birth"]),
            "gender": member["gender"],
            "marital_status": member["marital_status"],
            "social_economic_category": (member["caste_category"] or "").casefold(),
            "disability": "yes" if member["is_disabled"] else "no",
            "is_head": bool(member["is_head_of_family"]) or member["relation_to_head"] == "self",
            "pregnancy_status": member["pregnancy_status"],
            "disability_percentage": member["disability_percentage"],
            "income": {
                "amount": income["monthly_income"] if income else 0,
                "period": "monthly",
                "source": income["occupation_type"] if income else None,
            },
        }
        if income:
            built["occupation"] = income["occupation_type"]
        if access:
            built["bank_account_available"] = _yes_no(access["has_bank_account"])
        members.append(built)

    locations = []
    for location in rows_to_list(db.execute(
        """SELECT location_type, state, district, village_or_town, is_rural
           FROM household_locations WHERE household_id = ?""",
        (household_id,),
    ).fetchall()):
        area_type = None
        if location["is_rural"] == 1:
            area_type = "rural"
        elif location["is_rural"] == 0:
            area_type = "urban"
        locations.append({
            "type": location["location_type"],
            "state": location["state"],
            "district": location["district"],
            "village_or_town": location["village_or_town"],
            "area_type": area_type,
        })

    document_rows = rows_to_list(db.execute(
        "SELECT document_type, is_available FROM government_documents WHERE household_id = ?",
        (household_id,),
    ).fetchall())
    documents = None
    if document_rows:
        documents = {}
        for document in document_rows:
            if document["is_available"] == "Yes" or document["document_type"] not in documents:
                documents[document["document_type"]] = _yes_no(document["is_available"])

    loans = []
    for loan in rows_to_list(db.execute(
        "SELECT loan_type, repayment_status FROM loans WHERE household_id = ?",
        (household_id,),
    ).fetchall()):
        loans.append({
            "loan_type": loan["loan_type"],
            "active": "yes" if loan["repayment_status"] == "active" else "no",
        })

    asset_flags = {}
    household = {}
    has_farm_land = False
    asset_names = {
        "vehicle_two_wheeler": "two_wheeler",
        "vehicle_four_wheeler": "four_wheeler",
        "tractor": "tractor",
    }
    for asset in rows_to_list(db.execute(
        """SELECT asset_type, ownership_status, quantity_or_area, unit
           FROM household_assets WHERE household_id = ?""",
        (household_id,),
    ).fetchall()):
        flag = asset_names.get(asset["asset_type"])
        if flag:
            asset_flags[flag] = "yes"
        if asset["asset_type"] == "house_pucca":
            household["house_type"] = "pucca"
        elif asset["asset_type"] == "house_kaccha" and "house_type" not in household:
            household["house_type"] = "kaccha"
        if asset["asset_type"] == "land_agricultural" and asset["ownership_status"] == "owned":
            has_farm_land = True
            unit = str(asset["unit"] or "").casefold()
            if asset["quantity_or_area"] is not None and "acre" in unit:
                household["landholding_acres"] = asset["quantity_or_area"]

    if has_farm_land:
        for member in members:
            if member["is_head"]:
                member["land_ownership"] = "cultivable_land"

    household_row = db.execute(
        "SELECT lpg_connection, ration_card_category FROM households WHERE household_id = ?",
        (household_id,),
    ).fetchone()
    if household_row is not None:
        if household_row["lpg_connection"]:
            household["lpg_connection"] = household_row["lpg_connection"]
        if household_row["ration_card_category"]:
            household["ration_card_category"] = household_row["ration_card_category"]

    existing = []
    scheme_ids = {}
    for scheme in rows_to_list(db.execute(
        "SELECT scheme_id, scheme_code, scheme_name FROM government_schemes"
    ).fetchall()):
        if scheme["scheme_code"]:
            scheme_ids[scheme["scheme_code"]] = scheme["scheme_id"]
        if scheme["scheme_name"]:
            scheme_ids[scheme["scheme_name"].casefold()] = scheme["scheme_id"]

    for enrolled in rows_to_list(db.execute(
        """SELECT gs.scheme_code, hs.enrollment_status
           FROM household_schemes hs
           JOIN government_schemes gs ON gs.scheme_id = hs.scheme_id
           WHERE hs.household_id = ?""",
        (household_id,),
    ).fetchall()):
        status = "receiving" if enrolled["enrollment_status"] == "enrolled" else enrolled["enrollment_status"]
        existing.append({"scheme_code": enrolled["scheme_code"], "status": status})

    return {
        "family": {"members": members},
        "household": household,
        "locations": locations,
        "documents": documents,
        "loans": loans,
        "assets": asset_flags,
        "existing_schemes": existing,
        "scheme_ids_by_code": scheme_ids,
    }


def public_user_profile(db, user_id: int):
    """Short profile the chatbot shows after login. None when the account is missing."""
    user = db.execute(
        "SELECT user_id, email, username, is_active FROM users WHERE user_id = ?",
        (user_id,),
    ).fetchone()
    if user is None or not user["is_active"]:
        return None

    name = user["username"] or user["email"]
    age = None
    occupation = None
    state = None
    district = None
    annual_income = None

    household = db.execute(
        "SELECT household_id, household_head_name, total_household_income FROM households WHERE user_id = ?",
        (user_id,),
    ).fetchone()
    if household is not None:
        name = household["household_head_name"] or name
        annual_income = (household["total_household_income"] or 0) * 12
        head = db.execute(
            """SELECT member_id, full_name, date_of_birth FROM family_members
               WHERE household_id = ?
               ORDER BY is_head_of_family DESC, member_id ASC LIMIT 1""",
            (household["household_id"],),
        ).fetchone()
        if head is not None:
            name = head["full_name"] or name
            age = _age_from_dob(head["date_of_birth"])
            income = db.execute(
                """SELECT occupation_type FROM member_income
                   WHERE member_id = ?
                   ORDER BY CASE income_source WHEN 'primary' THEN 0 ELSE 1 END
                   LIMIT 1""",
                (head["member_id"],),
            ).fetchone()
            if income is not None:
                occupation = income["occupation_type"]
        location = db.execute(
            """SELECT state, district FROM household_locations
               WHERE household_id = ?
               ORDER BY CASE location_type WHEN 'current' THEN 0 WHEN 'permanent' THEN 1 ELSE 2 END
               LIMIT 1""",
            (household["household_id"],),
        ).fetchone()
        if location is not None:
            state = location["state"]
            district = location["district"]

    return {
        "user_id": user["user_id"],
        "name": name,
        "age": age,
        "state": state,
        "district": district,
        "occupation": occupation,
        "annual_income": annual_income,
    }
