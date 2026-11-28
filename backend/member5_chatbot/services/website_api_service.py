import logging
from dataclasses import dataclass
from typing import Dict, List, Optional
import httpx
from config import allows_remote_url, settings

logger = logging.getLogger("member5.website_api")


class WebsiteAPIError(Exception):
    pass


@dataclass
class ProfileLookupResult:
    status: str
    profile: Optional[Dict] = None


# Isolated mock data strictly for local/automated testing
_MOCK_ACCOUNTS: Dict[str, Dict] = {
    "ramesh@example.gov.in": {
        "password": "Password123!",
        "profile": {
            "user_id": "USER123",
            "name": "Ramesh Kumar",
            "age": 34,
            "state": "Madhya Pradesh",
            "district": "Bhopal",
            "occupation": "Farmer",
            "annual_income": 150000,
        },
    },
}


class WebsiteAPIService:
    async def authenticate(self, email: str, password: str) -> ProfileLookupResult:
        normalized_email = email.strip().lower()
        if settings.USE_MOCK_WEBSITE_API:
            account = _MOCK_ACCOUNTS.get(normalized_email)
            if not account or account["password"] != password:
                return ProfileLookupResult(status="NOT_FOUND")
            return ProfileLookupResult(status="FOUND", profile=account["profile"])

        if not allows_remote_url(settings.WEBSITE_API_BASE_URL):
            raise WebsiteAPIError("WEBSITE_API_BASE_URL must be HTTPS, or HTTP on localhost")

        headers = {"Authorization": f"Bearer {settings.WEBSITE_API_SECRET}"}
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.post(
                    f"{settings.WEBSITE_API_BASE_URL.rstrip('/')}/api/auth/login",
                    json={"email": normalized_email, "password": password},
                    headers=headers,
                )
                if resp.status_code == 404:
                    return ProfileLookupResult(status="NOT_FOUND")
                if resp.status_code == 401:
                    return ProfileLookupResult(status="NOT_FOUND")
                resp.raise_for_status()
                data = resp.json()
                if not data.get("success") or not data.get("user"):
                    return ProfileLookupResult(status="NOT_FOUND")
                return ProfileLookupResult(status="FOUND", profile=data["user"])
        except Exception as exc:
            logger.error("Website API failure: %s", type(exc).__name__)
            raise WebsiteAPIError("Website backend unavailable") from exc

    async def get_profile_by_user_id(self, website_user_id: str) -> Optional[Dict]:
        if settings.USE_MOCK_WEBSITE_API:
            for account in _MOCK_ACCOUNTS.values():
                profile = account["profile"]
                if profile["user_id"] == website_user_id:
                    return profile
            return None

        headers = {"Authorization": f"Bearer {settings.WEBSITE_API_SECRET}"}
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(
                    f"{settings.WEBSITE_API_BASE_URL.rstrip('/')}/api/users/profile",
                    params={"user_id": website_user_id},
                    headers=headers,
                )
                if resp.status_code == 404:
                    return None
                resp.raise_for_status()
                return resp.json().get("user")
        except Exception as exc:
            logger.error("Website profile fetch failure: %s", type(exc).__name__)
            raise WebsiteAPIError("Website backend unavailable") from exc