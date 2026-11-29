"""
JanSarthi backend entry point.

    python app.py            # dev server
    gunicorn 'app:create_app()'   # production

Run `python -c "from db import init_db; init_db()"` once (or just start
the app — create_app() calls it automatically if the DB file is absent)
to create instance/jansarthi.db from schema.sql.
"""
import os

# Vercel can write only under /tmp. The hosted scheme catalogue is read from Turso.
if os.environ.get("VERCEL"):
    os.environ.setdefault("JANSARTHI_DB_PATH", "/tmp/jansarthi.db")

from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

from auth import auth_bp
from catalogue import seed_government_schemes
from db import DB_PATH, _connect, close_db, ensure_profile_columns, init_db
from details_api import details_bp
from family_api import family_bp
from households_api import households_bp, meta_bp
from profile_api import profile_bp
from recommendations_api import recommendations_bp
from schemes_api import schemes_bp
from validators import ValidationError


def create_app():
    app = Flask(__name__)
    app.config["SECRET_KEY"] = os.environ.get("JANSARTHI_SECRET_KEY", "dev-only-change-me")
    app.config["JSON_SORT_KEYS"] = False

    if app.config["SECRET_KEY"] == "dev-only-change-me" and os.environ.get("FLASK_ENV") == "production":
        raise RuntimeError("JANSARTHI_SECRET_KEY must be set in production")

    # CORS: restrict to the frontend origin(s) via env var, comma-separated.
    # Example: CORS_ORIGINS="https://jansarthi.vercel.app,http://localhost:5173"
    cors_origins = [o.strip() for o in os.environ.get(
        "CORS_ORIGINS", "http://localhost:5173,http://localhost:3000"
    ).split(",") if o.strip()]
    CORS(
        app,
        resources={r"/api/*": {"origins": cors_origins}},
        supports_credentials=False,
        methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )

    if not DB_PATH.exists():
        init_db()
    else:
        connection = _connect()
        try:
            ensure_profile_columns(connection)
            seed_government_schemes(connection)
        finally:
            connection.close()

    app.teardown_appcontext(close_db)

    app.register_blueprint(auth_bp)
    app.register_blueprint(households_bp)
    app.register_blueprint(meta_bp)
    app.register_blueprint(family_bp)
    app.register_blueprint(details_bp)
    app.register_blueprint(schemes_bp)
    app.register_blueprint(recommendations_bp)
    app.register_blueprint(profile_bp)

    @app.errorhandler(ValidationError)
    def handle_validation_error(err):
        return jsonify(err.to_dict()), 400

    @app.errorhandler(HTTPException)
    def handle_http_exception(err):
        return jsonify({"error": err.description}), err.code

    @app.errorhandler(Exception)
    def handle_unexpected(err):
        app.logger.exception("Unhandled error")
        # Never leak stack traces / internal SQL to clients.
        return jsonify({"error": "Internal server error"}), 500

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"})

    @app.get("/api/public/schemes")
    def public_schemes():
        from public_schemes import load_public_schemes
        from turso_client import TursoError

        try:
            schemes = load_public_schemes()
        except TursoError as error:
            return jsonify({"error": str(error), "schemes": []}), 503
        return jsonify({"schemes": schemes})

    return app


app = create_app()


if __name__ == "__main__":
    app.run(debug=True, port=5000)
