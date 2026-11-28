"""
The backend, and only the backend, talks to SQLite. This module builds a
plain-JSON household profile from the normalized tables, hands it to
recommendation_engine.generate(), and persists whatever comes back into
`recommendations`. The model process (if external) never sees a DB
connection or household_id-to-table mapping — just the JSON payload.
"""
import datetime

from flask import Blueprint, g, jsonify, request

from auth import assert_owns_household, token_required
from db import get_db, row_to_dict, rows_to_list, transaction
import recommendation_engine

recommendations_bp = Blueprint("recommendations", __name__, url_prefix="/api/households/<int:household_id>")


def _age_from_dob(dob: str | None) -> int | None:
    if not dob:
        return None
    try:
        birth = datetime.date.fromisoformat(dob)
    except ValueError:
        return None
    today = datetime.date.today()
    return today.year - birth.year - ((today.month, today.day) < (birth.month, birth.day))


def build_recommendation_input(db, household_id: int) -> dict:
    """Assemble the minimal, de-identified-where-possible JSON the model needs.
    No phone numbers, passwords, or document numbers — document availability
    is already Yes/No only at the source."""
    household = row_to_dict(db.execute(
        "SELECT household_id, total_household_income, questionnaire_status FROM households WHERE household_id = ?",
        (household_id,),
    ).fetchone())

    members_rows = rows_to_list(db.execute(
        "SELECT member_id, gender, date_of_birth, caste_category, is_disabled FROM family_members WHERE household_id = ?",
        (household_id,),
    ).fetchall())
    members = []
    for m in members_rows:
        access = row_to_dict(db.execute(
            "SELECT has_bank_account FROM member_financial_access WHERE member_id = ?",
            (m["member_id"],),
        ).fetchone())
        members.append({
            "member_id": m["member_id"],
            "gender": m["gender"],
            "age": _age_from_dob(m["date_of_birth"]),
            "caste_category": m["caste_category"],
            "is_disabled": bool(m["is_disabled"]),
            "has_bank_account": (access or {}).get("has_bank_account", "No"),
        })

    documents = rows_to_list(db.execute(
        "SELECT document_type, member_id, is_available FROM government_documents WHERE household_id = ?",
        (household_id,),
    ).fetchall())

    assets = rows_to_list(db.execute(
        "SELECT asset_type, ownership_status, estimated_value FROM household_assets WHERE household_id = ?",
        (household_id,),
    ).fetchall())

    loans = rows_to_list(db.execute(
        "SELECT loan_type, outstanding_amount, repayment_status FROM loans WHERE household_id = ?",
        (household_id,),
    ).fetchall())

    existing_schemes = rows_to_list(db.execute(
        """SELECT hs.scheme_id, hs.enrollment_status FROM household_schemes hs
           WHERE hs.household_id = ?""",
        (household_id,),
    ).fetchall())

    candidate_schemes = rows_to_list(db.execute(
        "SELECT scheme_id, scheme_name, category, scheme_level FROM government_schemes WHERE is_active = 1"
    ).fetchall())

    return {
        "household_id": household["household_id"],
        "total_household_income": household["total_household_income"],
        "members": members,
        "documents_available": documents,
        "assets": assets,
        "loans": loans,
        "existing_schemes": existing_schemes,
        "candidate_schemes": candidate_schemes,
    }


@recommendations_bp.post("/recommendations/generate")
@token_required
def generate_recommendations(household_id):
    try:
        assert_owns_household(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    db = get_db()
    household = db.execute(
        "SELECT household_id FROM households WHERE household_id = ?", (household_id,)
    ).fetchone()
    if household is None:
        return jsonify({"error": "Household not found"}), 404

    profile_json = build_recommendation_input(db, household_id)

    # Model boundary: a plain dict in, a plain list of dicts out.
    suggestions = recommendation_engine.generate(profile_json)

    with transaction() as tx:
        for s in suggestions:
            tx.execute(
                """INSERT INTO recommendations
                   (household_id, scheme_id, member_id, confidence_score, rationale, model_version)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (household_id, s["scheme_id"], s.get("member_id"), s["confidence_score"],
                 s["rationale"], recommendation_engine.MODEL_VERSION),
            )

    return jsonify({
        "generated_count": len(suggestions),
        "model_version": recommendation_engine.MODEL_VERSION,
    }), 201


@recommendations_bp.get("/recommendations")
@token_required
def list_recommendations(household_id):
    try:
        assert_owns_household(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403
    db = get_db()
    return jsonify(rows_to_list(db.execute(
        """SELECT r.*, gs.scheme_name, gs.category, gs.benefit_summary, gs.official_url
           FROM recommendations r
           LEFT JOIN government_schemes gs ON gs.scheme_id = r.scheme_id
           WHERE r.household_id = ?
           ORDER BY r.confidence_score DESC""",
        (household_id,),
    ).fetchall()))


@recommendations_bp.patch("/recommendations/<int:recommendation_id>")
@token_required
def update_recommendation_status(household_id, recommendation_id):
    """Applicant marks a recommendation viewed/applied/dismissed."""
    try:
        assert_owns_household(household_id)
    except PermissionError as e:
        return jsonify({"error": str(e)}), 403

    data = request.get_json(force=True, silent=True) or {}
    status = data.get("status")
    if status not in ("viewed", "applied", "dismissed"):
        return jsonify({"error": "status must be one of: viewed, applied, dismissed"}), 400

    db = get_db()
    result = db.execute(
        "UPDATE recommendations SET status = ? WHERE recommendation_id = ? AND household_id = ?",
        (status, recommendation_id, household_id),
    )
    db.commit()
    if result.rowcount == 0:
        return jsonify({"error": "Recommendation not found"}), 404
    return jsonify(row_to_dict(db.execute(
        "SELECT * FROM recommendations WHERE recommendation_id = ?", (recommendation_id,)
    ).fetchone()))
