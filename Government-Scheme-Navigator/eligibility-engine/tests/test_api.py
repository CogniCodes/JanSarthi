from app import app


def test_browser_get_shows_the_engine_is_running():
    client = app.test_client()

    for path in ("/", "/match"):
        response = client.get(path)
        assert response.status_code == 200
        assert b"eligibility engine is running" in response.data


def test_health():
    response = app.test_client().get("/health")

    assert response.status_code == 200
    assert response.get_json()["status"] == "ok"


def test_match_requires_a_profile_object():
    response = app.test_client().post("/match", json={})

    assert response.status_code == 400


def test_match_hides_ineligible_schemes_unless_requested():
    client = app.test_client()
    payload = {
        "profile": {
            "family": {
                "members": [{
                    "member_id": "head",
                    "age": 25,
                    "gender": "female",
                    "occupation": "farmer",
                    "land_ownership": "cultivable_land",
                    "is_head": True,
                    "disability": "no",
                }]
            },
            "household": {"lpg_connection": "none"},
            "locations": [{"type": "current", "state": "Madhya Pradesh"}],
        }
    }

    hidden = client.post("/match", json=payload)
    shown = client.post("/match?include_ineligible=true", json=payload)

    assert hidden.status_code == 200
    assert all(item["status"] != "not_eligible" for item in hidden.get_json()["recommendations"])
    assert any(item["scheme_code"] == "ESHRAM" for item in shown.get_json()["recommendations"])
