"""
Authentication is kept entirely separate from household/questionnaire
data: this module only ever touches `users` (and, once at registration,
creates the single linked row in `households`). No occupation, income,
caste, document or asset data is readable or writable through anything
in this file.
"""
import datetime
import functools
import os

import jwt
from flask import Blueprint, current_app, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash

from db import get_db, row_to_dict, transaction
from household_profile import public_user_profile
from validators import ValidationError, require_fields

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

JWT_ALGO = "HS256"
JWT_EXPIRY_HOURS = 12


def _secret():
    # In production this MUST come from a secrets manager / env var,
    # never a hardcoded default.
    return current_app.config["SECRET_KEY"]


def issue_token(user_id: int, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "iat": datetime.datetime.utcnow(),
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=JWT_EXPIRY_HOURS),
    }
    return jwt.encode(payload, _secret(), algorithm=JWT_ALGO)


def token_required(fn):
    """Populates g.user_id / g.role from a valid Bearer token."""

    @functools.wraps(fn)
    def wrapper(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return jsonify({"error": "Missing or malformed Authorization header"}), 401
        token = header.split(" ", 1)[1]
        try:
            payload = jwt.decode(token, _secret(), algorithms=[JWT_ALGO])
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Token expired"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid token"}), 401
        g.user_id = payload["sub"]
        g.role = payload["role"]
        return fn(*args, **kwargs)

    return wrapper


def admin_required(fn):
    @functools.wraps(fn)
    def wrapper(*args, **kwargs):
        if g.get("role") != "admin":
            return jsonify({"error": "Admin privileges required"}), 403
        return fn(*args, **kwargs)
    return wrapper


def household_id_for_current_user() -> int | None:
    db = get_db()
    row = db.execute(
        "SELECT household_id FROM households WHERE user_id = ?", (g.user_id,)
    ).fetchone()
    return row["household_id"] if row else None


def assert_owns_household(household_id: int):
    """Applicants may only touch their own household; admins/field workers may touch any."""
    if g.role in ("admin", "field_worker"):
        return
    own_id = household_id_for_current_user()
    if own_id != household_id:
        raise PermissionError("You do not have access to this household")


def _normalize_email(raw: str) -> str:
    return raw.strip().lower()


@auth_bp.post("/register")
def register():
    """Email + password only. phone_number/username may still be stored
    later as optional profile fields, but are never required and are
    never used for login."""
    data = request.get_json(force=True, silent=True) or {}
    try:
        require_fields(data, ["email", "password"])
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    email = _normalize_email(data["email"])
    if "@" not in email or "." not in email.split("@")[-1]:
        return jsonify({"error": "Please provide a valid email address", "field": "email"}), 400

    password = data["password"]
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters", "field": "password"}), 400

    db = get_db()
    existing = db.execute(
        "SELECT user_id FROM users WHERE email = ?", (email,)
    ).fetchone()
    if existing:
        return jsonify({"error": "An account with this email already exists"}), 409

    password_hash = generate_password_hash(password)

    # Every registered user gets exactly one household row immediately —
    # created in the same transaction as the user, so the 1:1 invariant
    # ("every registered user should have a connected household profile")
    # can never be violated by a partial write.
    with transaction() as tx:
        cur = tx.execute(
            """INSERT INTO users (email, username, phone_number, password_hash, role)
               VALUES (?, ?, ?, ?, 'applicant')""",
            (email, data.get("username"), data.get("phone_number"), password_hash),
        )
        user_id = cur.lastrowid
        tx.execute(
            """INSERT INTO households (user_id, household_head_name, questionnaire_status, current_step)
               VALUES (?, ?, 'draft', 'household_profile')""",
            (user_id, data.get("household_head_name")),
        )

    token = issue_token(user_id, "applicant")
    return jsonify({"token": token, "user_id": user_id}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(force=True, silent=True) or {}
    try:
        require_fields(data, ["email", "password"])
    except ValidationError as e:
        return jsonify(e.to_dict()), 400

    db = get_db()
    user = db.execute(
        "SELECT * FROM users WHERE email = ?", (_normalize_email(data["email"]),)
    ).fetchone()
    if not user or not check_password_hash(user["password_hash"], data["password"]):
        return jsonify({"error": "Invalid email or password"}), 401
    if not user["is_active"]:
        return jsonify({"error": "Account is disabled"}), 403

    token = issue_token(user["user_id"], user["role"])
    return jsonify({
        "token": token,
        "user_id": user["user_id"],
        "role": user["role"],
        "success": True,
        "user": public_user_profile(db, user["user_id"]),
    }), 200


@auth_bp.get("/me")
@token_required
def me():
    db = get_db()
    user = row_to_dict(db.execute(
        "SELECT user_id, email, username, phone_number, role, created_at FROM users WHERE user_id = ?",
        (g.user_id,),
    ).fetchone())
    household = row_to_dict(db.execute(
        "SELECT household_id, questionnaire_status, current_step FROM households WHERE user_id = ?",
        (g.user_id,),
    ).fetchone())
    return jsonify({"user": user, "household": household})
