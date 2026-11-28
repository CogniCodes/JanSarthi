import re

from telegram import (
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    ReplyKeyboardRemove,
    Update,
)
from telegram.ext import (
    CallbackQueryHandler,
    CommandHandler,
    ContextTypes,
    ConversationHandler,
    MessageHandler,
    filters,
)

from config import settings
from database import (
    get_session,
    link_user_account,
    set_language,
    update_guidance_progress,
)
from locales.messages import t
from services.eligibility_service import EligibilityAPIError, EligibilityService
from services.website_api_service import WebsiteAPIError, WebsiteAPIService

WAITING_EMAIL, WAITING_PASSWORD = range(2)

website_service = WebsiteAPIService()
eligibility_service = EligibilityService()


def _welcome_keyboard() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        [
            [InlineKeyboardButton("Log In", callback_data="start_login")],
            [
                InlineKeyboardButton("English", callback_data="lang_en"),
                InlineKeyboardButton("हिंदी", callback_data="lang_hi"),
            ],
        ]
    )


def _profile_keyboard() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        [
            [InlineKeyboardButton("Find Eligible Schemes", callback_data="find_schemes")],
            [
                InlineKeyboardButton("View Profile", callback_data="view_profile"),
                InlineKeyboardButton("Main Menu", callback_data="main_menu"),
            ],
        ]
    )


async def start_cmd(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    user_id = update.effective_user.id
    session = get_session(user_id)
    lang = session["language"]
    await update.effective_message.reply_text(
        t(lang, "welcome"),
        reply_markup=_welcome_keyboard(),
    )
    return ConversationHandler.END


async def help_cmd(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    session = get_session(update.effective_user.id)
    await update.effective_message.reply_text(t(session["language"], "help_text"))


async def language_cmd(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    session = get_session(update.effective_user.id)
    await update.effective_message.reply_text(
        t(session["language"], "welcome"),
        reply_markup=_welcome_keyboard(),
    )


async def menu_cmd(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    session = get_session(update.effective_user.id)
    lang = session["language"]
    if session["is_linked"]:
        await update.effective_message.reply_text(
            t(lang, "schemes_header"),
            reply_markup=_profile_keyboard(),
        )
    else:
        await update.effective_message.reply_text(
            t(lang, "welcome"),
            reply_markup=_welcome_keyboard(),
        )


async def set_lang_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    query = update.callback_query
    await query.answer()
    lang = "hi" if query.data == "lang_hi" else "en"
    set_language(query.from_user.id, lang)
    await query.edit_message_text(t(lang, "welcome"), reply_markup=_welcome_keyboard())


async def begin_login(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    query = update.callback_query
    await query.answer()
    session = get_session(query.from_user.id)
    lang = session["language"]
    await query.message.reply_text(t(lang, "ask_email"), reply_markup=ReplyKeyboardRemove())
    return WAITING_EMAIL


async def receive_email(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    user_id = update.effective_user.id
    session = get_session(user_id)
    lang = session["language"]
    email = (update.message.text or "").strip()
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
        await update.message.reply_text(t(lang, "invalid_email"))
        return WAITING_EMAIL

    context.user_data["login_email"] = email.lower()
    await update.message.reply_text(t(lang, "ask_password"))
    return WAITING_PASSWORD


async def receive_password(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    user_id = update.effective_user.id
    session = get_session(user_id)
    lang = session["language"]
    email = context.user_data.pop("login_email", "")
    password = update.message.text or ""

    try:
        lookup = await website_service.authenticate(email, password)
    except WebsiteAPIError:
        await update.message.reply_text(t(lang, "api_error"))
        return ConversationHandler.END

    if lookup.status == "NOT_FOUND":
        msg = t(lang, "invalid_credentials")
        if settings.WEBSITE_REGISTRATION_URL:
            msg += f"\n{settings.WEBSITE_REGISTRATION_URL}"
        await update.message.reply_text(msg)
        return ConversationHandler.END

    profile = lookup.profile
    linked, _ = link_user_account(
        telegram_user_id=user_id,
        verified_email=email,
        website_user_id=profile["user_id"],
        session_ttl=settings.SESSION_EXPIRY_SECONDS,
    )
    if not linked:
        await update.message.reply_text(t(lang, "already_linked"))
        return ConversationHandler.END

    confirmation = t(lang, "profile_found").format(
        name=profile.get("name", "N/A"),
        age=profile.get("age", "N/A"),
        state=profile.get("state", "N/A"),
        occupation=profile.get("occupation", "N/A"),
    )
    await update.message.reply_text(confirmation, reply_markup=_profile_keyboard())
    return ConversationHandler.END


async def profile_actions_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    query = update.callback_query
    await query.answer()
    user_id = query.from_user.id
    session = get_session(user_id)
    lang = session["language"]

    if not session["is_linked"] or not session["website_user_id"]:
        await query.edit_message_text(t(lang, "welcome"), reply_markup=_welcome_keyboard())
        return

    if query.data == "main_menu":
        await query.edit_message_text(t(lang, "schemes_header"), reply_markup=_profile_keyboard())
        return

    if query.data == "view_profile":
        try:
            profile = await website_service.get_profile_by_user_id(session["website_user_id"])
        except WebsiteAPIError:
            await query.edit_message_text(t(lang, "api_error"))
            return
        if not profile:
            await query.edit_message_text(t(lang, "not_registered"))
            return
        msg = t(lang, "profile_found").format(
            name=profile.get("name", "N/A"),
            age=profile.get("age", "N/A"),
            state=profile.get("state", "N/A"),
            occupation=profile.get("occupation", "N/A"),
        )
        await query.edit_message_text(msg, reply_markup=_profile_keyboard())
        return

    if query.data == "find_schemes":
        try:
            schemes = await eligibility_service.get_eligible_schemes(session["website_user_id"])
        except EligibilityAPIError:
            await query.edit_message_text(t(lang, "api_error"))
            return

        context.user_data["schemes"] = {s["scheme_id"]: s for s in schemes}
        buttons = [
            [InlineKeyboardButton(s["name"], callback_data=f"scheme:{s['scheme_id']}")]
            for s in schemes
        ]
        buttons.append([InlineKeyboardButton("Main Menu", callback_data="main_menu")])
        lines = [t(lang, "schemes_header"), ""]
        for idx, s in enumerate(schemes, start=1):
            lines.append(f"{idx}. {s['name']}")
        await query.edit_message_text("\n".join(lines), reply_markup=InlineKeyboardMarkup(buttons))


async def scheme_guidance_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    query = update.callback_query
    await query.answer()
    user_id = query.from_user.id
    session = get_session(user_id)
    schemes_map = context.user_data.get("schemes", {})

    data = query.data
    if data.startswith("scheme:"):
        scheme_id = data.split(":", 1)[1]
        step_idx = 0
    elif data.startswith("step:"):
        _, scheme_id, step_str = data.split(":")
        step_idx = int(step_str)
    else:
        return

    scheme = schemes_map.get(scheme_id)
    if not scheme:
        await query.edit_message_text("Please select 'Find Eligible Schemes' again.", reply_markup=_profile_keyboard())
        return

    steps = scheme.get("steps", [])
    step_idx = max(0, min(step_idx, max(0, len(steps) - 1)))
    update_guidance_progress(user_id, scheme_id, step_idx)

    docs = "\n".join(f"• {doc}" for doc in scheme.get("documents", []))
    step_text = steps[step_idx] if steps else "Follow official portal instructions."
    text = (
        f"*{scheme['name']}*\n"
        f"Benefits: {scheme.get('benefits', '')}\n\n"
        f"*Required Documents Checklist:*\n{docs}\n\n"
        f"*Application Guidance (Step {step_idx + 1}/{max(1, len(steps))}):*\n{step_text}\n\n"
        f"Official Portal: {scheme.get('official_url', '')}"
    )

    nav_row = []
    if step_idx > 0:
        nav_row.append(InlineKeyboardButton("Previous Step", callback_data=f"step:{scheme_id}:{step_idx - 1}"))
    if step_idx < len(steps) - 1:
        nav_row.append(InlineKeyboardButton("Next Step", callback_data=f"step:{scheme_id}:{step_idx + 1}"))

    kb = []
    if nav_row:
        kb.append(nav_row)
    kb.append([InlineKeyboardButton("Back to Schemes", callback_data="find_schemes")])
    await query.edit_message_text(text, reply_markup=InlineKeyboardMarkup(kb), parse_mode="Markdown")


def register_handlers(app) -> None:
    conv = ConversationHandler(
        entry_points=[CallbackQueryHandler(begin_login, pattern="^start_login$")],
        states={
            WAITING_EMAIL: [
                MessageHandler(filters.TEXT & ~filters.COMMAND, receive_email)
            ],
            WAITING_PASSWORD: [
                MessageHandler(filters.TEXT & ~filters.COMMAND, receive_password)
            ],
        },
        fallbacks=[CommandHandler("start", start_cmd)],
    )
    app.add_handler(CommandHandler("start", start_cmd))
    app.add_handler(CommandHandler("help", help_cmd))
    app.add_handler(CommandHandler("language", language_cmd))
    app.add_handler(CommandHandler("menu", menu_cmd))
    app.add_handler(CallbackQueryHandler(set_lang_callback, pattern="^lang_(en|hi)$"))
    app.add_handler(conv)
    app.add_handler(CallbackQueryHandler(profile_actions_callback, pattern="^(find_schemes|view_profile|main_menu)$"))
    app.add_handler(CallbackQueryHandler(scheme_guidance_callback, pattern="^(scheme:|step:)"))