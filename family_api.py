"""
Everything keyed off an individual family member: the member record
itself, their occupation/income rows, and their bank/insurance access
flags. Kept in one file because these three tables are always read and
written together from the UI's "family member" step.
"""
from flask import Blueprint, g, jsonify, request

from auth import assert_owns_household, token_required
from db import get_db, row_to_dict, rows_to_list
from validators import (
    ValidationError, check_enum, check_non_negative_number, check_yes_no, require_fields,
)

family_bp = Blueprint("family", __name__, url_prefix="/api/households/<int:household_id>")


def _authorize(household_id):
    assert_owns_household(household_id)


def _member_belongs_to_household(db, household_id, member_id):
    row = db.execute(
        "SELECT 1 FROM family_members WHERE member_id = ? AND household_id = ?",
        (member_id, household_id),
    ).fetchone()
    return row is not None


# ---------------------------------------------------------------- members
@family_bp.get("/members")
@token_required
def list_members(household_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    return jsonify(rows_to_list(db.execute(
        "SELECT * FROM family_members WHERE household_id = ?", (household_id,)
    ).fetchall()))


@family_bp.post("/members")
@token_required
def add_member(household_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    data = request.get_json(force=True, silent=True) or {}
    try:
        require_fields(data, ["full_name", "relation_to_head", "gender", "caste_category"])
        check_enum(data, "relation_to_head")
        check_enum(data, "gender")
        check_enum(data, "caste_category")
        if data.get("marital_status") is not None:
            check_enum(data, "marital_status", required=False)
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    db = get_db()
    if data.get("is_head_of_family"):
        existing_head = db.execute(
            "SELECT 1 FROM family_members WHERE household_id = ? AND is_head_of_family = 1",
            (household_id,),
        ).fetchone()
        if existing_head:
            return jsonify({"error": "This household already has a head of family"}), 409

    cur = db.execute(
        """INSERT INTO family_members
           (household_id, full_name, relation_to_head, gender, date_of_birth,
            marital_status, caste_category, education_level, is_disabled, is_head_of_family,
            disability_percentage, pregnancy_status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (household_id, data["full_name"], data["relation_to_head"], data["gender"],
         data.get("date_of_birth"), data.get("marital_status"), data["caste_category"],
         data.get("education_level"), int(bool(data.get("is_disabled", False))),
         int(bool(data.get("is_head_of_family", False))),
         data.get("disability_percentage"), data.get("pregnancy_status")),
    )
    db.commit()
    member = row_to_dict(db.execute(
        "SELECT * FROM family_members WHERE member_id = ?", (cur.lastrowid,)
    ).fetchone())
    return jsonify(member), 201


@family_bp.patch("/members/<int:member_id>")
@token_required
def update_member(household_id, member_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    db = get_db()
    if not _member_belongs_to_household(db, household_id, member_id):
        return jsonify({"error": "Member not found in this household"}), 404

    data = request.get_json(force=True, silent=True) or {}
    allowed = {"full_name", "relation_to_head", "gender", "date_of_birth", "marital_status",
               "caste_category", "education_level", "is_disabled", "is_head_of_family",
               "disability_percentage", "pregnancy_status"}
    updates = {k: v for k, v in data.items() if k in allowed}
    if not updates:
        return jsonify({"error": "No updatable fields supplied"}), 400

    try:
        for enum_field in ("relation_to_head", "gender", "marital_status", "caste_category"):
            if enum_field in updates:
                check_enum(updates, enum_field)
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    set_clause = ", ".join(f"{k} = ?" for k in updates)
    db.execute(
        f"UPDATE family_members SET {set_clause} WHERE member_id = ?",
        (*updates.values(), member_id),
    )
    db.commit()
    return jsonify(row_to_dict(db.execute(
        "SELECT * FROM family_members WHERE member_id = ?", (member_id,)
    ).fetchone()))


@family_bp.delete("/members/<int:member_id>")
@token_required
def delete_member(household_id, member_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    if not _member_belongs_to_household(db, household_id, member_id):
        return jsonify({"error": "Member not found in this household"}), 404
    db.execute("DELETE FROM family_members WHERE member_id = ?", (member_id,))
    db.commit()
    return "", 204


# ------------------------------------------------------------- income
@family_bp.get("/members/<int:member_id>/income")
@token_required
def list_income(household_id, member_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    if not _member_belongs_to_household(db, household_id, member_id):
        return jsonify({"error": "Member not found in this household"}), 404
    return jsonify(rows_to_list(db.execute(
        "SELECT * FROM member_income WHERE member_id = ?", (member_id,)
    ).fetchall()))


@family_bp.post("/members/<int:member_id>/income")
@token_required
def add_income(household_id, member_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    data = request.get_json(force=True, silent=True) or {}
    try:
        require_fields(data, ["occupation_type", "monthly_income"])
        check_enum(data, "occupation_type")
        check_enum(data, "employer_type", required=False)
        check_enum(data, "income_source", required=False)
        check_non_negative_number(data, "monthly_income")
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    db = get_db()
    if not _member_belongs_to_household(db, household_id, member_id):
        return jsonify({"error": "Member not found in this household"}), 404

    try:
        cur = db.execute(
            """INSERT INTO member_income
               (member_id, occupation_type, employer_type, income_source, monthly_income, is_seasonal)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (member_id, data["occupation_type"], data.get("employer_type"),
             data.get("income_source", "primary"), data["monthly_income"],
             int(bool(data.get("is_seasonal", False)))),
        )
    except Exception as e:
        if "UNIQUE" in str(e):
            return jsonify({"error": "This member already has an income record for that income_source"}), 409
        raise
    db.commit()
    return jsonify(row_to_dict(db.execute(
        "SELECT * FROM member_income WHERE income_id = ?", (cur.lastrowid,)
    ).fetchone())), 201


@family_bp.patch("/members/<int:member_id>/income/<int:income_id>")
@token_required
def update_income(household_id, member_id, income_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    db = get_db()
    row = db.execute(
        """SELECT mi.* FROM member_income mi
           JOIN family_members fm ON fm.member_id = mi.member_id
           WHERE mi.income_id = ? AND mi.member_id = ? AND fm.household_id = ?""",
        (income_id, member_id, household_id),
    ).fetchone()
    if row is None:
        return jsonify({"error": "Income record not found"}), 404

    data = request.get_json(force=True, silent=True) or {}
    allowed = {"occupation_type", "employer_type", "income_source", "monthly_income", "is_seasonal"}
    updates = {k: v for k, v in data.items() if k in allowed}
    if not updates:
        return jsonify({"error": "No updatable fields supplied"}), 400

    try:
        for enum_field in ("occupation_type", "employer_type", "income_source"):
            if enum_field in updates:
                check_enum(updates, enum_field)
        if "monthly_income" in updates:
            check_non_negative_number(updates, "monthly_income")
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    set_clause = ", ".join(f"{k} = ?" for k in updates)
    db.execute(
        f"UPDATE member_income SET {set_clause} WHERE income_id = ?",
        (*updates.values(), income_id),
    )
    db.commit()
    return jsonify(row_to_dict(db.execute(
        "SELECT * FROM member_income WHERE income_id = ?", (income_id,)
    ).fetchone()))


@family_bp.delete("/members/<int:member_id>/income/<int:income_id>")
@token_required
def delete_income(household_id, member_id, income_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    db.execute(
        """DELETE FROM member_income WHERE income_id = ? AND member_id = ?
           AND member_id IN (SELECT member_id FROM family_members WHERE household_id = ?)""",
        (income_id, member_id, household_id),
    )
    db.commit()
    return "", 204


# --------------------------------------------------- financial access
@family_bp.put("/members/<int:member_id>/financial-access")
@token_required
def upsert_financial_access(household_id, member_id):
    """One row per member — PUT semantics (create or replace)."""
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    data = request.get_json(force=True, silent=True) or {}
    try:
        check_yes_no(data, "has_bank_account")
        check_yes_no(data, "has_life_insurance", required=False)
        check_yes_no(data, "has_health_insurance", required=False)
        check_yes_no(data, "has_pension_enrollment", required=False)
        check_enum(data, "bank_account_type", required=False)
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    db = get_db()
    if not _member_belongs_to_household(db, household_id, member_id):
        return jsonify({"error": "Member not found in this household"}), 404

    db.execute(
        """INSERT INTO member_financial_access
               (member_id, has_bank_account, bank_account_type, has_life_insurance,
                has_health_insurance, has_pension_enrollment, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
           ON CONFLICT(member_id) DO UPDATE SET
               has_bank_account = excluded.has_bank_account,
               bank_account_type = excluded.bank_account_type,
               has_life_insurance = excluded.has_life_insurance,
               has_health_insurance = excluded.has_health_insurance,
               has_pension_enrollment = excluded.has_pension_enrollment,
               updated_at = datetime('now')""",
        (member_id, data["has_bank_account"], data.get("bank_account_type"),
         data.get("has_life_insurance", "No"), data.get("has_health_insurance", "No"),
         data.get("has_pension_enrollment", "No")),
    )
    db.commit()
    return jsonify(row_to_dict(db.execute(
        "SELECT * FROM member_financial_access WHERE member_id = ?", (member_id,)
    ).fetchone()))
