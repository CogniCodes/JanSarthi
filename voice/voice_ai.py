import os
from pathlib import Path

from google import genai
from google.genai import types
from gtts import gTTS
from pydantic import BaseModel

VOICE_DIR = Path(__file__).resolve().parent
REPLY_AUDIO = VOICE_DIR / "reply.mp3"

_client = None


class UserProfile(BaseModel):
    transcript: str
    language_code: str  # e.g. 'hi', 'ta', 'te', 'bn', 'en'
    age: int | None
    income: int | None
    state: str | None
    occupation: str | None
    is_complete: bool
    reply_message: str


def get_client():
    global _client
    if _client is None:
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            raise RuntimeError("Set GEMINI_API_KEY before using the voice module.")
        _client = genai.Client(api_key=api_key)
    return _client


GTTS_LANGS = {"en", "hi", "mr", "bn", "ta", "te", "gu", "kn", "ml", "pa"}

SITE_LANGUAGE_CODES = ("en", "hi", "mr", "bn", "ta", "te", "gu", "kn", "ml", "or", "pa", "as")


def normalize_language(language_code: str | None) -> str:
    code = (language_code or "").split("-")[0].strip().lower()
    if code in SITE_LANGUAGE_CODES:
        return code
    return "en"


def save_reply_audio(text: str, language_code: str) -> str | None:
    """Save a gTTS reply when that language is supported. Odia and Assamese are left to the browser."""
    lang = normalize_language(language_code)
    if lang not in GTTS_LANGS:
        return None
    try:
        gTTS(text=text, lang=lang, slow=False).save(REPLY_AUDIO)
    except Exception:
        return None
    return str(REPLY_AUDIO)


def _profile_prompt(language_code: str, transcript: str | None = None) -> str:
    heard = f'The citizen already said: """{transcript}"""\n' if transcript else ""
    return f"""
    {heard}The citizen selected language code '{language_code}'.
    1. Put the spoken words in 'transcript'.
    2. Set language_code to '{language_code}'.
    3. Extract 'age', annual 'income' in INR, Indian 'state', and 'occupation' if mentioned.
    4. Set 'is_complete' to True ONLY if all 4 fields (age, income, state, occupation) are provided.
    5. Write a polite 'reply_message' in language '{language_code}':
       - If any of the 4 fields are missing, ask for the missing details.
       - If all 4 are present, confirm their profile back to them.
    """


def _result_from_profile(profile: UserProfile, language_code: str) -> dict:
    audio_path = save_reply_audio(profile.reply_message, language_code or profile.language_code)
    data = profile.model_dump()
    data["language_code"] = normalize_language(language_code or profile.language_code)
    return {"data": data, "audio_path": audio_path}


def process_transcript(transcript: str, language_code: str) -> dict:
    selected = normalize_language(language_code)
    response = get_client().models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=_profile_prompt(selected, transcript),
        config={
            "response_mime_type": "application/json",
            "response_schema": UserProfile,
        },
    )
    profile: UserProfile = response.parsed
    if not profile.transcript:
        profile.transcript = transcript
    return _result_from_profile(profile, selected)


def process_audio(audio_path: str, mime_type: str = "audio/wav", language_code: str | None = None) -> dict:
    with open(audio_path, "rb") as audio_file:
        audio_bytes = audio_file.read()

    selected = normalize_language(language_code) if language_code else ""
    prompt = _profile_prompt(selected or "the language spoken in the audio")

    response = get_client().models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=[
            types.Part.from_bytes(data=audio_bytes, mime_type=mime_type or "audio/wav"),
            prompt,
        ],
        config={
            "response_mime_type": "application/json",
            "response_schema": UserProfile,
        },
    )

    profile: UserProfile = response.parsed
    return _result_from_profile(profile, selected or profile.language_code)
