"""
Household-level repeatable data that isn't tied to a single member in
the way income is: addresses, document availability flags, assets,
loans — plus consent, which is intentionally isolated here as its own
small, auditable surface.
"""
from flask import Blueprint, g, jsonify, request

from auth import assert_owns_household, token_required
from db import get_db, row_to_dict, rows_to_list
from validators import (
    ValidationError, check_enum, check_non_negative_number, check_pincode,
    check_yes_no, require_fields,
)

details_bp = Blueprint("details", __name__, url_prefix="/api/households/<int:household_id>")


def _authorize(household_id):
    assert_owns_household(household_id)


# ------------------------------------------------------------ locations
@details_bp.get("/locations")
@token_required
def list_locations(household_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    return jsonify(rows_to_list(db.execute(
        "SELECT * FROM household_locations WHERE household_id = ?", (household_id,)
    ).fetchall()))


@details_bp.post("/locations")
@token_required
def add_location(household_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    data = request.get_json(force=True, silent=True) or {}
    try:
        require_fields(data, ["location_type", "district", "state"])
        check_enum(data, "location_type")
        check_pincode(data)
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    db = get_db()
    cur = db.execute(
        """INSERT INTO household_locations
           (household_id, location_type, address_line1, address_line2, village_or_town,
            tehsil, district, state, pincode, is_rural)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (household_id, data["location_type"], data.get("address_line1"), data.get("address_line2"),
         data.get("village_or_town"), data.get("tehsil"), data["district"], data["state"],
         data.get("pincode"), data.get("is_rural")),
    )
    db.commit()
    return jsonify(row_to_dict(db.execute(
        "SELECT * FROM household_locations WHERE location_id = ?", (cur.lastrowid,)
    ).fetchone())), 201


@details_bp.patch("/locations/<int:location_id>")
@token_required
def update_location(household_id, location_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    allowed = {"location_type", "address_line1", "address_line2", "village_or_town",
               "tehsil", "district", "state", "pincode", "is_rural"}
    data = request.get_json(force=True, silent=True) or {}
    updates = {k: v for k, v in data.items() if k in allowed}
    if not updates:
        return jsonify({"error": "No updatable fields supplied"}), 400
    try:
        if "location_type" in updates:
            check_enum(updates, "location_type")
        if "pincode" in updates:
            check_pincode(updates)
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    result = db.execute(
        f"UPDATE household_locations SET {', '.join(f'{k} = ?' for k in updates)} "
        "WHERE location_id = ? AND household_id = ?",
        (*updates.values(), location_id, household_id),
    )
    db.commit()
    if result.rowcount == 0:
        return jsonify({"error": "Location not found"}), 404
    return jsonify(row_to_dict(db.execute(
        "SELECT * FROM household_locations WHERE location_id = ?", (location_id,)
    ).fetchone()))


@details_bp.delete("/locations/<int:location_id>")
@token_required
def delete_location(household_id, location_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    db.execute("DELETE FROM household_locations WHERE location_id = ? AND household_id = ?",
               (location_id, household_id))
    db.commit()
    return "", 204


# ------------------------------------------------------------ documents
@details_bp.get("/documents")
@token_required
def list_documents(household_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    return jsonify(rows_to_list(db.execute(
        "SELECT * FROM government_documents WHERE household_id = ?", (household_id,)
    ).fetchall()))


@details_bp.put("/documents")
@token_required
def upsert_document(household_id):
    """Yes/No availability only — never a file upload or document number.

    Body: {"document_type": "aadhaar", "is_available": "Yes", "member_id": 3}
    member_id omitted => household-level document (e.g. ration card).
    """
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    data = request.get_json(force=True, silent=True) or {}
    try:
        require_fields(data, ["document_type", "is_available"])
        check_enum(data, "document_type")
        check_yes_no(data, "is_available")
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    member_id = data.get("member_id")
    db = get_db()
    if member_id is not None:
        belongs = db.execute(
            "SELECT 1 FROM family_members WHERE member_id = ? AND household_id = ?",
            (member_id, household_id),
        ).fetchone()
        if not belongs:
            return jsonify({"error": "member_id does not belong to this household"}), 404

    db.execute(
        """INSERT INTO government_documents (household_id, member_id, document_type, is_available, updated_at)
           VALUES (?, ?, ?, ?, datetime('now'))
           ON CONFLICT(uniq_key) DO UPDATE SET
               is_available = excluded.is_available, updated_at = datetime('now')""",
        (household_id, member_id, data["document_type"], data["is_available"]),
    )
    db.commit()
    return jsonify(row_to_dict(db.execute(
        """SELECT * FROM government_documents
           WHERE household_id = ? AND document_type = ? AND (member_id IS ? )""",
        (household_id, data["document_type"], member_id),
    ).fetchone()))


# ---------------------------------------------------------------- assets
@details_bp.get("/assets")
@token_required
def list_assets(household_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    return jsonify(rows_to_list(db.execute(
        "SELECT * FROM household_assets WHERE household_id = ?", (household_id,)
    ).fetchall()))


@details_bp.post("/assets")
@token_required
def add_asset(household_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    data = request.get_json(force=True, silent=True) or {}
    try:
        require_fields(data, ["asset_type", "ownership_status"])
        check_enum(data, "asset_type")
        check_enum(data, "ownership_status")
        if data.get("quantity_or_area") is not None:
            check_non_negative_number(data, "quantity_or_area")
        if data.get("estimated_value") is not None:
            check_non_negative_number(data, "estimated_value")
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    db = get_db()
    cur = db.execute(
        """INSERT INTO household_assets
           (household_id, asset_type, ownership_status, quantity_or_area, unit, estimated_value)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (household_id, data["asset_type"], data["ownership_status"],
         data.get("quantity_or_area"), data.get("unit"), data.get("estimated_value")),
    )
    db.commit()
    return jsonify(row_to_dict(db.execute(
        "SELECT * FROM household_assets WHERE asset_id = ?", (cur.lastrowid,)
    ).fetchone())), 201


@details_bp.delete("/assets/<int:asset_id>")
@token_required
def delete_asset(household_id, asset_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    db.execute("DELETE FROM household_assets WHERE asset_id = ? AND household_id = ?",
               (asset_id, household_id))
    db.commit()
    return "", 204


# ----------------------------------------------------------------- loans
@details_bp.get("/loans")
@token_required
def list_loans(household_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    return jsonify(rows_to_list(db.execute(
        "SELECT * FROM loans WHERE household_id = ?", (household_id,)
    ).fetchall()))


@details_bp.post("/loans")
@token_required
def add_loan(household_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    data = request.get_json(force=True, silent=True) or {}
    try:
        require_fields(data, ["loan_type", "lender_type", "loan_amount"])
        check_enum(data, "loan_type")
        check_enum(data, "lender_type")
        check_non_negative_number(data, "loan_amount")
        outstanding = data.get("outstanding_amount", data["loan_amount"])
        check_non_negative_number({"outstanding_amount": outstanding}, "outstanding_amount")
        if outstanding > data["loan_amount"]:
            return jsonify({"error": "outstanding_amount cannot exceed loan_amount"}), 400
        check_enum(data, "repayment_status", required=False)
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    db = get_db()
    if data.get("member_id") is not None:
        belongs = db.execute(
            "SELECT 1 FROM family_members WHERE member_id = ? AND household_id = ?",
            (data["member_id"], household_id),
        ).fetchone()
        if not belongs:
            return jsonify({"error": "member_id does not belong to this household"}), 404

    cur = db.execute(
        """INSERT INTO loans (household_id, member_id, loan_type, lender_type, loan_amount,
                               outstanding_amount, interest_rate_pct, loan_taken_date, repayment_status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (household_id, data.get("member_id"), data["loan_type"], data["lender_type"],
         data["loan_amount"], outstanding, data.get("interest_rate_pct"),
         data.get("loan_taken_date"), data.get("repayment_status", "active")),
    )
    db.commit()
    return jsonify(row_to_dict(db.execute(
        "SELECT * FROM loans WHERE loan_id = ?", (cur.lastrowid,)
    ).fetchone())), 201


@details_bp.patch("/loans/<int:loan_id>")
@token_required
def update_loan(household_id, loan_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    allowed = {"outstanding_amount", "interest_rate_pct", "repayment_status"}
    data = request.get_json(force=True, silent=True) or {}
    updates = {k: v for k, v in data.items() if k in allowed}
    if not updates:
        return jsonify({"error": "No updatable fields supplied"}), 400
    try:
        if "repayment_status" in updates:
            check_enum(updates, "repayment_status")
        if "outstanding_amount" in updates:
            check_non_negative_number(updates, "outstanding_amount")
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    result = db.execute(
        f"UPDATE loans SET {', '.join(f'{k} = ?' for k in updates)} WHERE loan_id = ? AND household_id = ?",
        (*updates.values(), loan_id, household_id),
    )
    db.commit()
    if result.rowcount == 0:
        return jsonify({"error": "Loan not found"}), 404
    return jsonify(row_to_dict(db.execute("SELECT * FROM loans WHERE loan_id = ?", (loan_id,)).fetchone()))


@details_bp.delete("/loans/<int:loan_id>")
@token_required
def delete_loan(household_id, loan_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    db.execute("DELETE FROM loans WHERE loan_id = ? AND household_id = ?", (loan_id, household_id))
    db.commit()
    return "", 204


# -------------------------------------------------------------- consent
@details_bp.get("/consents")
@token_required
def list_consents(household_id):
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    return jsonify(rows_to_list(db.execute(
        "SELECT * FROM household_consents WHERE household_id = ?", (household_id,)
    ).fetchall()))


@details_bp.put("/consents")
@token_required
def record_consent(household_id):
    """Consent is stored separately from questionnaire data and is itself
    append/overwrite-only per (household, consent_type) — never silently
    inferred from other fields."""
    try:
        _authorize(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    data = request.get_json(force=True, silent=True) or {}
    try:
        require_fields(data, ["consent_type", "consent_given"])
        check_enum(data, "consent_type")
        check_yes_no(data, "consent_given")
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    db = get_db()
    db.execute(
        """INSERT INTO household_consents
               (household_id, user_id, consent_type, consent_given, consent_version,
                ip_address, consent_timestamp)
           VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
           ON CONFLICT(household_id, consent_type) DO UPDATE SET
               consent_given = excluded.consent_given,
               consent_version = excluded.consent_version,
               ip_address = excluded.ip_address,
               consent_timestamp = datetime('now')""",
        (household_id, g.user_id, data["consent_type"], data["consent_given"],
         data.get("consent_version", "v1"), request.remote_addr),
    )
    db.commit()
    return jsonify(row_to_dict(db.execute(
        "SELECT * FROM household_consents WHERE household_id = ? AND consent_type = ?",
        (household_id, data["consent_type"]),
    ).fetchone()))
