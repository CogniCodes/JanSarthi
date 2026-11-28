"""
Two concerns kept apart on purpose:
  - government_schemes: the master catalogue — independent of any
    household, maintained by admins, read by everyone.
  - household_schemes: which of those schemes a given household already
    benefits from — always a foreign key into the catalogue, never a
    copy of scheme text.
"""
from flask import Blueprint, g, jsonify, request

from auth import admin_required, assert_owns_household, token_required
from db import get_db, row_to_dict, rows_to_list
from validators import ValidationError, check_enum, require_fields

schemes_bp = Blueprint("schemes", __name__, url_prefix="/api")


# ------------------------------------------------------- master catalogue
@schemes_bp.get("/schemes")
@token_required
def list_schemes():
    """Public (any authenticated role) read of the active catalogue, with
    optional ?category= and ?state= filters."""
    db = get_db()
    query = "SELECT * FROM government_schemes WHERE is_active = 1"
    params = []
    category = request.args.get("category")
    state = request.args.get("state")
    if category:
        query += " AND category = ?"
        params.append(category)
    if state:
        query += " AND (state_name = ? OR scheme_level = 'central')"
        params.append(state)
    return jsonify(rows_to_list(db.execute(query, params).fetchall()))


@schemes_bp.get("/schemes/<int:scheme_id>")
@token_required
def get_scheme(scheme_id):
    db = get_db()
    row = row_to_dict(db.execute(
        "SELECT * FROM government_schemes WHERE scheme_id = ?", (scheme_id,)
    ).fetchone())
    if row is None:
        return jsonify({"error": "Scheme not found"}), 404
    return jsonify(row)


@schemes_bp.post("/schemes")
@token_required
@admin_required
def create_scheme():
    data = request.get_json(force=True, silent=True) or {}
    try:
        require_fields(data, ["scheme_name", "scheme_level"])
        check_enum(data, "scheme_level")
        check_enum(data, "category", required=False)
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    db = get_db()
    try:
        cur = db.execute(
            """INSERT INTO government_schemes
               (scheme_name, scheme_code, scheme_level, state_name, department, category,
                description, eligibility_summary, benefit_summary, official_url)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (data["scheme_name"], data.get("scheme_code"), data["scheme_level"],
             data.get("state_name"), data.get("department"), data.get("category"),
             data.get("description"), data.get("eligibility_summary"),
             data.get("benefit_summary"), data.get("official_url")),
        )
    except Exception as e:
        if "UNIQUE" in str(e):
            return jsonify({"error": "A scheme with this name or code already exists"}), 409
        raise
    db.commit()
    return jsonify(row_to_dict(db.execute(
        "SELECT * FROM government_schemes WHERE scheme_id = ?", (cur.lastrowid,)
    ).fetchone())), 201


@schemes_bp.patch("/schemes/<int:scheme_id>")
@token_required
@admin_required
def update_scheme(scheme_id):
    data = request.get_json(force=True, silent=True) or {}
    allowed = {"scheme_name", "scheme_code", "state_name", "department", "category",
               "description", "eligibility_summary", "benefit_summary", "official_url", "is_active"}
    updates = {k: v for k, v in data.items() if k in allowed}
    if not updates:
        return jsonify({"error": "No updatable fields supplied"}), 400
    try:
        if "category" in updates:
            check_enum(updates, "category")
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    db = get_db()
    result = db.execute(
        f"UPDATE government_schemes SET {', '.join(f'{k} = ?' for k in updates)}, "
        "updated_at = datetime('now') WHERE scheme_id = ?",
        (*updates.values(), scheme_id),
    )
    db.commit()
    if result.rowcount == 0:
        return jsonify({"error": "Scheme not found"}), 404
    return jsonify(row_to_dict(db.execute(
        "SELECT * FROM government_schemes WHERE scheme_id = ?", (scheme_id,)
    ).fetchone()))


# ---------------------------------------------------- household benefits
@schemes_bp.get("/households/<int:household_id>/schemes")
@token_required
def list_household_schemes(household_id):
    try:
        assert_owns_household(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    return jsonify(rows_to_list(db.execute(
        """SELECT hs.*, gs.scheme_name, gs.category, gs.scheme_level
           FROM household_schemes hs
           JOIN government_schemes gs ON gs.scheme_id = hs.scheme_id
           WHERE hs.household_id = ?""",
        (household_id,),
    ).fetchall()))


@schemes_bp.post("/households/<int:household_id>/schemes")
@token_required
def add_household_scheme(household_id):
    try:
        assert_owns_household(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    data = request.get_json(force=True, silent=True) or {}
    try:
        require_fields(data, ["scheme_id", "enrollment_status"])
        check_enum(data, "enrollment_status")
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    db = get_db()
    scheme = db.execute(
        "SELECT 1 FROM government_schemes WHERE scheme_id = ?", (data["scheme_id"],)
    ).fetchone()
    if not scheme:
        return jsonify({"error": "scheme_id does not exist in the master catalogue"}), 404

    if data.get("member_id") is not None:
        belongs = db.execute(
            "SELECT 1 FROM family_members WHERE member_id = ? AND household_id = ?",
            (data["member_id"], household_id),
        ).fetchone()
        if not belongs:
            return jsonify({"error": "member_id does not belong to this household"}), 404

    try:
        cur = db.execute(
            """INSERT INTO household_schemes
               (household_id, scheme_id, member_id, enrollment_status, enrollment_date, notes)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (household_id, data["scheme_id"], data.get("member_id"), data["enrollment_status"],
             data.get("enrollment_date"), data.get("notes")),
        )
    except Exception as e:
        if "UNIQUE" in str(e):
            return jsonify({"error": "This household-scheme-member combination is already recorded"}), 409
        raise
    db.commit()
    return jsonify(row_to_dict(db.execute(
        "SELECT * FROM household_schemes WHERE household_scheme_id = ?", (cur.lastrowid,)
    ).fetchone())), 201


@schemes_bp.patch("/households/<int:household_id>/schemes/<int:household_scheme_id>")
@token_required
def update_household_scheme(household_id, household_scheme_id):
    try:
        assert_owns_household(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    data = request.get_json(force=True, silent=True) or {}
    allowed = {"enrollment_status", "enrollment_date", "notes"}
    updates = {k: v for k, v in data.items() if k in allowed}
    if not updates:
        return jsonify({"error": "No updatable fields supplied"}), 400
    try:
        if "enrollment_status" in updates:
            check_enum(updates, "enrollment_status")
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    db = get_db()
    result = db.execute(
        f"UPDATE household_schemes SET {', '.join(f'{k} = ?' for k in updates)}, "
        "updated_at = datetime('now') WHERE household_scheme_id = ? AND household_id = ?",
        (*updates.values(), household_scheme_id, household_id),
    )
    db.commit()
    if result.rowcount == 0:
        return jsonify({"error": "Household scheme record not found"}), 404
    return jsonify(row_to_dict(db.execute(
        "SELECT * FROM household_schemes WHERE household_scheme_id = ?", (household_scheme_id,)
    ).fetchone()))


@schemes_bp.delete("/households/<int:household_id>/schemes/<int:household_scheme_id>")
@token_required
def delete_household_scheme(household_id, household_scheme_id):
    try:
        assert_owns_household(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    db.execute(
        "DELETE FROM household_schemes WHERE household_scheme_id = ? AND household_id = ?",
        (household_scheme_id, household_id),
    )
    db.commit()
    return "", 204
