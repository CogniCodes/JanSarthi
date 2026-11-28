import os
import sys
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath("backend/member5_chatbot"))

from config import settings
from database import get_session, init_db, link_user_account, set_language, update_guidance_progress
from main import app
from services.eligibility_service import EligibilityService
from services.website_api_service import WebsiteAPIService


@pytest.fixture(autouse=True)
def temp_db(tmp_path):
    settings.DATABASE_URL = f"sqlite:///{tmp_path / 'test_member5.db'}"
    settings.USE_MOCK_WEBSITE_API = True
    settings.USE_MOCK_ELIGIBILITY_API = True
    init_db()


@pytest.mark.asyncio
async def test_website_profile_lookup_and_linking():
    ws = WebsiteAPIService()
    found = await ws.authenticate("ramesh@example.gov.in", "Password123!")
    assert found.status == "FOUND"
    assert found.profile["user_id"] == "USER123"

    missing = await ws.authenticate("missing@example.gov.in", "wrong")
    assert missing.status == "NOT_FOUND"

    ok, _ = link_user_account(201, "ramesh@example.gov.in", "USER123", session_ttl=3600)
    assert ok
    ok_hijack, status = link_user_account(202, "ramesh@example.gov.in", "USER123", session_ttl=3600)
    assert not ok_hijack and status == "ALREADY_LINKED_OTHER"


@pytest.mark.asyncio
async def test_eligibility_and_guidance_progress():
    es = EligibilityService()
    schemes = await es.get_eligible_schemes("USER123")
    assert len(schemes) >= 1
    assert schemes[0]["scheme_id"] == "PM_KISAN"

    set_language(201, "hi")
    update_guidance_progress(201, "PM_KISAN", 2)
    sess = get_session(201)
    assert sess["language"] == "hi"
    assert sess["current_scheme_id"] == "PM_KISAN"
    assert sess["current_step"] == 2


def test_fastapi_endpoints():
    client = TestClient(app)
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["module"] == "member5_chatbot"

    unauth = client.post("/api/member5/schemes", json={"telegram_user_id": 999})
    assert unauth.status_code == 401

    link_user_account(301, "ramesh@example.gov.in", "USER123", session_ttl=3600)
    auth = client.post("/api/member5/schemes", json={"telegram_user_id": 301})
    assert auth.status_code == 200
    assert auth.json()["user"]["user_id"] == "USER123"
