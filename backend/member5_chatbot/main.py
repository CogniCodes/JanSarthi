from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from telegram.ext import ApplicationBuilder

from config import settings
from database import get_session, init_db
from handlers.bot_handlers import register_handlers
from services.eligibility_service import EligibilityAPIError, EligibilityService
from services.website_api_service import WebsiteAPIError, WebsiteAPIService

website_service = WebsiteAPIService()
eligibility_service = EligibilityService()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    tg_app = None
    if settings.TELEGRAM_BOT_TOKEN and settings.TELEGRAM_BOT_TOKEN != "TEST_TOKEN":
        tg_app = ApplicationBuilder().token(settings.TELEGRAM_BOT_TOKEN).build()
        register_handlers(tg_app)
        await tg_app.initialize()
        await tg_app.start()
        await tg_app.updater.start_polling()
    yield
    if tg_app:
        await tg_app.updater.stop()
        await tg_app.stop()
        await tg_app.shutdown()


app = FastAPI(title="Member 5 - Scheme Navigator Bot API", lifespan=lifespan)


@app.get("/health")
async def health():
    return {"status": "ok", "module": "member5_chatbot"}


@app.get("/api/member5/session/{telegram_user_id}")
async def read_session(telegram_user_id: int):
    session = get_session(telegram_user_id)
    return {
        "telegram_user_id": session["telegram_user_id"],
        "is_linked": bool(session["is_linked"]),
        "language": session["language"],
        "current_scheme_id": session["current_scheme_id"],
        "current_step": session["current_step"],
    }


class SchemeRequest(BaseModel):
    telegram_user_id: int


@app.post("/api/member5/schemes")
async def fetch_user_schemes(payload: SchemeRequest):
    session = get_session(payload.telegram_user_id)
    if not session["is_linked"] or not session["website_user_id"]:
        raise HTTPException(status_code=401, detail="Telegram account not verified/linked")
    try:
        profile = await website_service.get_profile_by_user_id(session["website_user_id"])
        schemes = await eligibility_service.get_eligible_schemes(session["website_user_id"])
        return {"user": profile, "schemes": schemes}
    except (WebsiteAPIError, EligibilityAPIError) as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc