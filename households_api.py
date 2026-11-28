"""
Core household endpoints:
  - GET/PATCH the household profile itself
  - progress save/resume (questionnaire_status, current_step, completed_steps)
  - a single aggregated "full profile" read (used by the UI review screen
    and by the recommendations module — see recommendations_api.py)
  - the transactional final-submission endpoint
"""
import json

from flask import Blueprint, g, jsonify, request

from auth import assert_owns_household, household_id_for_current_user, token_required
from db import get_db, row_to_dict, rows_to_list, transaction
from steps import QUESTIONNAIRE_STEPS, STEP_KEYS, VALID_CURRENT_STEPS
from validators import ValidationError, check_enum

households_bp = Blueprint("households", __name__, url_prefix="/api/households")
meta_bp = Blueprint("meta", __name__, url_prefix="/api/meta")


@meta_bp.get("/questionnaire-steps")
@token_required
def get_questionnaire_steps():
    """Exposes the 9-step -> table mapping so the frontend wizard and the
    backend can never disagree on step names or order."""
    return jsonify({"steps": QUESTIONNAIRE_STEPS})


def _get_household_or_404(db, household_id):
    row = db.execute(
        "SELECT * FROM households WHERE household_id = ?", (household_id,)
    ).fetchone()
    return row


_STEP_COUNT_SQL = {
    "family_members":
        "SELECT COUNT(*) AS c FROM family_members WHERE household_id = ?",
    "occupation_income":
        """SELECT COUNT(*) AS c FROM member_income mi
           JOIN family_members fm ON fm.member_id = mi.member_id
           WHERE fm.household_id = ?""",
    "location_details":
        "SELECT COUNT(*) AS c FROM household_locations WHERE household_id = ?",
    "government_documents":
        "SELECT COUNT(*) AS c FROM government_documents WHERE household_id = ?",
    "financial_access":
        """SELECT COUNT(*) AS c FROM member_financial_access mfa
           JOIN family_members fm ON fm.member_id = mfa.member_id
           WHERE fm.household_id = ?""",
    "assets":
        "SELECT COUNT(*) AS c FROM household_assets WHERE household_id = ?",
    "loans":
        "SELECT COUNT(*) AS c FROM loans WHERE household_id = ?",
    "existing_schemes":
        "SELECT COUNT(*) AS c FROM household_schemes WHERE household_id = ?",
}


def _compute_step_status(db, household_id, household_row, completed_steps):
    """Dynamically verifies each of the 9 steps against its mapped table(s),
    rather than trusting the frontend's completed_steps list alone."""
    status = []
    for step in QUESTIONNAIRE_STEPS:
        key = step["key"]
        if key == "household_profile":
            record_count = 1 if household_row["household_head_name"] else 0
        else:
            sql = _STEP_COUNT_SQL[key]
            record_count = db.execute(sql, (household_id,)).fetchone()["c"]
        status.append({
            "key": key,
            "label": step["label"],
            "order": step["order"],
            "tables": step["tables"],
            "record_count": record_count,
            "has_data": record_count > 0,
            "marked_complete": key in completed_steps,
        })
    return status


@households_bp.get("/me")
@token_required
def get_my_household():
    db = get_db()
    household_id = household_id_for_current_user()
    if household_id is None:
        return jsonify({"error": "No household found for this user"}), 404
    household_row = _get_household_or_404(db, household_id)
    household = row_to_dict(household_row)
    completed_steps = json.loads(household.pop("completed_steps_json"))
    household["completed_steps"] = completed_steps
    household["step_status"] = _compute_step_status(db, household_id, household_row, completed_steps)
    return jsonify(household)


@households_bp.patch("/<int:household_id>")
@token_required
def update_household_profile(household_id):
    try:
        assert_owns_household(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    data = request.get_json(force=True, silent=True) or {}
    allowed_fields = {"household_head_name", "lpg_connection", "ration_card_category"}
    updates = {k: v for k, v in data.items() if k in allowed_fields}
    if not updates:
        return jsonify({"error": "No updatable fields supplied"}), 400

    db = get_db()
    set_clause = ", ".join(f"{k} = ?" for k in updates)
    db.execute(
        f"UPDATE households SET {set_clause} WHERE household_id = ?",
        (*updates.values(), household_id),
    )
    db.commit()
    return jsonify(row_to_dict(_get_household_or_404(db, household_id)))


@households_bp.put("/<int:household_id>/progress")
@token_required
def save_progress(household_id):
    """Persist how far the user has gotten so they can resume later.

    Body: {"current_step": "family_members", "completed_steps": ["household_profile"]}
    """
    try:
        assert_owns_household(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    data = request.get_json(force=True, silent=True) or {}
    current_step = data.get("current_step")
    completed_steps = data.get("completed_steps")
    if current_step is None and completed_steps is None:
        return jsonify({"error": "Provide current_step and/or completed_steps"}), 400

    if current_step is not None and current_step not in VALID_CURRENT_STEPS:
        return jsonify({
            "error": f"'current_step' must be one of {sorted(VALID_CURRENT_STEPS)}",
            "field": "current_step",
        }), 400
    if completed_steps is not None:
        if not isinstance(completed_steps, list) or not all(isinstance(s, str) for s in completed_steps):
            return jsonify({"error": "'completed_steps' must be a list of step keys"}), 400
        invalid = [s for s in completed_steps if s not in STEP_KEYS]
        if invalid:
            return jsonify({
                "error": f"Unknown step key(s) in completed_steps: {invalid}. Valid keys: {sorted(STEP_KEYS)}",
            }), 400

    db = get_db()
    household = _get_household_or_404(db, household_id)
    if household is None:
        return jsonify({"error": "Household not found"}), 404

    new_step = current_step if current_step is not None else household["current_step"]
    new_completed = (
        json.dumps(completed_steps) if completed_steps is not None
        else household["completed_steps_json"]
    )
    new_status = household["questionnaire_status"]
    if new_status == "draft":
        new_status = "in_progress"

    db.execute(
        """UPDATE households
           SET current_step = ?, completed_steps_json = ?, questionnaire_status = ?
           WHERE household_id = ?""",
        (new_step, new_completed, new_status, household_id),
    )
    db.commit()
    refreshed = _get_household_or_404(db, household_id)
    return jsonify({
        "status": "saved",
        "current_step": new_step,
        "questionnaire_status": new_status,
        "step_status": _compute_step_status(db, household_id, refreshed, json.loads(new_completed)),
    })


def _build_full_profile(db, household_id):
    household_row = _get_household_or_404(db, household_id)
    if household_row is None:
        return None
    household = row_to_dict(household_row)
    completed_steps = json.loads(household.pop("completed_steps_json"))
    household["completed_steps"] = completed_steps
    household["step_status"] = _compute_step_status(db, household_id, household_row, completed_steps)

    members = rows_to_list(db.execute(
        "SELECT * FROM family_members WHERE household_id = ?", (household_id,)
    ).fetchall())
    for m in members:
        m["income_records"] = rows_to_list(db.execute(
            "SELECT * FROM member_income WHERE member_id = ?", (m["member_id"],)
        ).fetchall())
        m["financial_access"] = row_to_dict(db.execute(
            "SELECT * FROM member_financial_access WHERE member_id = ?", (m["member_id"],)
        ).fetchone())
        m["documents"] = rows_to_list(db.execute(
            "SELECT * FROM government_documents WHERE member_id = ?", (m["member_id"],)
        ).fetchall())

    household["family_members"] = members
    household["locations"] = rows_to_list(db.execute(
        "SELECT * FROM household_locations WHERE household_id = ?", (household_id,)
    ).fetchall())
    household["household_documents"] = rows_to_list(db.execute(
        "SELECT * FROM government_documents WHERE household_id = ? AND member_id IS NULL",
        (household_id,),
    ).fetchall())
    household["assets"] = rows_to_list(db.execute(
        "SELECT * FROM household_assets WHERE household_id = ?", (household_id,)
    ).fetchall())
    household["loans"] = rows_to_list(db.execute(
        "SELECT * FROM loans WHERE household_id = ?", (household_id,)
    ).fetchall())
    household["existing_schemes"] = rows_to_list(db.execute(
        """SELECT hs.*, gs.scheme_name, gs.category, gs.scheme_level
           FROM household_schemes hs
           JOIN government_schemes gs ON gs.scheme_id = hs.scheme_id
           WHERE hs.household_id = ?""",
        (household_id,),
    ).fetchall())
    household["consents"] = rows_to_list(db.execute(
        "SELECT * FROM household_consents WHERE household_id = ?", (household_id,)
    ).fetchall())
    return household


@households_bp.get("/<int:household_id>/full")
@token_required
def get_full_profile(household_id):
    try:
        assert_owns_household(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    db = get_db()
    profile = _build_full_profile(db, household_id)
    if profile is None:
        return jsonify({"error": "Household not found"}), 404
    return jsonify(profile)


# ---------------------------------------------------------------------
# Final submission — a single atomic transaction. Validates the minimum
# required data is present, flips status to 'submitted', and stamps
# submitted_at. Because `transaction()` wraps everything, a validation
# failure partway through leaves nothing half-written.
# ---------------------------------------------------------------------
@households_bp.post("/<int:household_id>/submit")
@token_required
def submit_household(household_id):
    try:
        assert_owns_household(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    db = get_db()
    household = _get_household_or_404(db, household_id)
    if household is None:
        return jsonify({"error": "Household not found"}), 404
    if household["questionnaire_status"] == "submitted":
        return jsonify({"error": "Household has already been submitted"}), 409

    errors = []

    member_count = db.execute(
        "SELECT COUNT(*) AS c FROM family_members WHERE household_id = ?", (household_id,)
    ).fetchone()["c"]
    if member_count == 0:
        errors.append("At least one family member is required")

    has_head = db.execute(
        "SELECT COUNT(*) AS c FROM family_members WHERE household_id = ? AND is_head_of_family = 1",
        (household_id,),
    ).fetchone()["c"]
    if member_count > 0 and has_head == 0:
        errors.append("Exactly one family member must be marked as head of family")

    location_count = db.execute(
        "SELECT COUNT(*) AS c FROM household_locations WHERE household_id = ?", (household_id,)
    ).fetchone()["c"]
    if location_count == 0:
        errors.append("At least one location (permanent address) is required")

    consent = db.execute(
        """SELECT consent_given FROM household_consents
           WHERE household_id = ? AND consent_type = 'data_collection'""",
        (household_id,),
    ).fetchone()
    if consent is None or consent["consent_given"] != "Yes":
        errors.append("Data-collection consent must be recorded before submission")

    if errors:
        return jsonify({"error": "Household is not ready for submission", "details": errors}), 422

    with transaction() as tx:
        tx.execute(
            """UPDATE households
               SET questionnaire_status = 'submitted',
                   current_step = 'completed',
                   submitted_at = datetime('now')
               WHERE household_id = ?""",
            (household_id,),
        )

    return jsonify({"status": "submitted", "household_id": household_id})
