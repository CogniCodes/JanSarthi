import os
from pathlib import Path

from flask import Flask, jsonify, request

from matcher import load_schemes, match_household


app = Flask(__name__)
_ENGINE_DIR = Path(__file__).resolve().parent
_REPO_ROOT = _ENGINE_DIR.parents[1]
_CATALOGUE = _REPO_ROOT / "data" / "schemes.json"
_SAMPLE = _ENGINE_DIR.parent / "data" / "schemes.json"
SCHEMES_FILE = _CATALOGUE if _CATALOGUE.exists() else _SAMPLE


@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    return response


HOME_PAGE = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>JanSarthi eligibility engine</title>
</head>
<body>
  <h1>JanSarthi eligibility engine is running</h1>
  <p>Check <a href="/health">/health</a> for the status response.</p>
  <p>Send a household profile with <code>POST /match</code>:</p>
  <pre>{
  "profile": {
    "family": { "members": [] },
    "locations": [{ "type": "current", "state": "Madhya Pradesh" }]
  }
}</pre>
</body>
</html>
"""


def home_page():
    return HOME_PAGE, 200, {"Content-Type": "text/html; charset=utf-8"}


@app.get("/")
def home():
    return home_page()


@app.get("/health")
def health():
    return jsonify(status="ok", message="JanSarthi eligibility engine is running")


@app.route("/match", methods=["GET", "POST", "OPTIONS"])
def match():
    if request.method == "OPTIONS":
        return ("", 204)
    if request.method == "GET":
        return home_page()

    body = request.get_json(silent=True) or {}
    profile = body.get("profile")
    if not isinstance(profile, dict):
        return jsonify(error="profile must be an object"), 400

    schemes = body.get("schemes")
    if schemes is None:
        schemes = load_schemes(SCHEMES_FILE)
    elif not isinstance(schemes, list):
        return jsonify(error="schemes must be a list"), 400

    try:
        recommendations = match_household(schemes, profile)
    except ValueError as error:
        return jsonify(error=str(error)), 400

    include_ineligible = request.args.get("include_ineligible", "false").strip().casefold() == "true"
    if not include_ineligible:
        recommendations = [
            item for item in recommendations if item["status"] != "not_eligible"
        ]

    return jsonify(recommendations=recommendations)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5001"))
    app.run(host="127.0.0.1", port=port)
