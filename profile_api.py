"""Chatbot-facing routes.

Member 5 calls these with a shared service token, not a citizen JWT.
POST /api/eligibility/match and GET /api/users/profile.
"""
import os

from flask import Blueprint, jsonify, request

from db import get_db
from household_profile import build_engine_profile, public_user_profile
import recommendation_engine

profile_bp = Blueprint("service_profile", __name__)


def _service_error():
    expected = os.environ.get("JANSARTHI_SERVICE_TOKEN", "")
    header = request.headers.get("Authorization", "")
    if not expected:
        return jsonify({"error": "JANSARTHI_SERVICE_TOKEN is not configured"}), 503
    if header != f"Bearer {expected}":
        return jsonify({"error": "Invalid service token"}), 401
    return None


def _user_id_from(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


@profile_bp.get("/api/users/profile")
def service_profile():
    denied = _service_error()
    if denied:
        return denied
    user_id = _user_id_from(request.args.get("user_id"))
    if user_id is None:
        return jsonify({"error": "user_id is required"}), 400
    profile = public_user_profile(get_db(), user_id)
    if profile is None:
        return jsonify({"error": "Account not found"}), 404
    return jsonify({"user": profile})


def _chatbot_scheme(item):
    benefits = item.get("benefits") or []
    if isinstance(benefits, list):
        benefit_text = "; ".join(
            part.get("description", "")
            for part in benefits
            if isinstance(part, dict) and part.get("description")
        )
    else:
        benefit_text = str(benefits)
    documents = []
    for document in item.get("documents") or []:
        if isinstance(document, dict) and document.get("name"):
            documents.append(document["name"])
        elif isinstance(document, str):
            documents.append(document)
    steps = []
    for step in item.get("steps") or []:
        if isinstance(step, dict) and step.get("instruction"):
            steps.append(step["instruction"])
        elif isinstance(step, str):
            steps.append(step)
    if item.get("status") in {"potentially_eligible", "likely_eligible"}:
        label = "Potentially Eligible"
    else:
        label = "Needs more information"
    return {
        "scheme_id": item.get("scheme_code"),
        "name": item.get("scheme_name"),
        "status": label,
        "benefits": benefit_text,
        "documents": documents,
        "steps": steps,
        "official_url": item.get("application_url"),
    }


@profile_bp.post("/api/eligibility/match")
def service_match():
    denied = _service_error()
    if denied:
        return denied
    body = request.get_json(silent=True) or {}
    user_id = _user_id_from(body.get("user_id"))
    if user_id is None:
        return jsonify({"error": "user_id is required"}), 400

    db = get_db()
    household = db.execute(
        "SELECT household_id FROM households WHERE user_id = ?",
        (user_id,),
    ).fetchone()
    if household is None:
        return jsonify({"error": "Household not found"}), 404

    profile = build_engine_profile(db, household["household_id"])
    visible = [
        _chatbot_scheme(item)
        for item in recommendation_engine.score_profile(profile)
        if item["status"] != "not_eligible"
    ]
    return jsonify({"schemes": visible})
