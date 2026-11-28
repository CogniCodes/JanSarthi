from pathlib import Path
from urllib.parse import urlparse

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    TELEGRAM_BOT_TOKEN: str = "TEST_TOKEN"

    WEBSITE_API_BASE_URL: str = "https://localhost:8001"
    WEBSITE_API_SECRET: str = ""
    WEBSITE_REGISTRATION_URL: str = ""
    USE_MOCK_WEBSITE_API: bool = True

    ELIGIBILITY_API_BASE_URL: str = "https://localhost:8004"
    ELIGIBILITY_API_TOKEN: str = ""
    USE_MOCK_ELIGIBILITY_API: bool = True

    SESSION_EXPIRY_SECONDS: int = 86400
    DATABASE_URL: str = f"sqlite:///{BASE_DIR / 'member5.db'}"

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


def allows_remote_url(url: str) -> bool:
    """HTTPS anywhere, and HTTP only for this machine."""
    parsed = urlparse(url)
    if parsed.scheme == "https":
        return True
    host = (parsed.hostname or "").lower()
    return parsed.scheme == "http" and host in {"localhost", "127.0.0.1"}


settings = Settings()
