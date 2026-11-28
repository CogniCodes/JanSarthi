"""
The backend, and only the backend, talks to SQLite. This module builds a
plain-JSON household profile from the normalized tables, hands it to
recommendation_engine.generate(), and persists whatever comes back into
`recommendations`. The model process (if external) never sees a DB
connection or household_id-to-table mapping — just the JSON payload.
"""
from flask import Blueprint, jsonify, request

from auth import assert_owns_household, token_required
from db import get_db, row_to_dict, rows_to_list, transaction
from household_profile import build_engine_profile
import recommendation_engine

recommendations_bp = Blueprint("recommendations", __name__, url_prefix="/api/households/<int:household_id>")


def build_recommendation_input(db, household_id: int) -> dict:
    """Household JSON for the rules engine. Document values stay Yes/No."""
    return build_engine_profile(db, household_id)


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
                (household_id, s.get("scheme_id"), s.get("member_id"), s["confidence_score"],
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
