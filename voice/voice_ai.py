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


def process_audio(audio_path: str, mime_type: str = "audio/wav") -> dict:
    with open(audio_path, "rb") as audio_file:
        audio_bytes = audio_file.read()

    prompt = """
    Listen to this regional Indian audio carefully.
    1. Transcribe exactly what the user said in 'transcript'.
    2. Identify the 2-letter ISO language code (e.g., 'hi' for Hindi, 'ta' for Tamil, 'te' for Telugu, 'bn' for Bengali, 'mr' for Marathi, 'en' for English).
    3. Extract 'age', annual 'income' (in INR), Indian 'state', and 'occupation' if mentioned.
    4. Set 'is_complete' to True ONLY if all 4 fields (age, income, state, occupation) are provided.
    5. Write a polite 'reply_message' in the SAME language the user spoke:
       - If any of the 4 fields are missing, ask for the missing details.
       - If all 4 are present, confirm their profile back to them.
    """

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
    supported_langs = ["hi", "ta", "te", "bn", "mr", "gu", "kn", "ml", "en"]
    tts_lang = profile.language_code if profile.language_code in supported_langs else "hi"

    tts = gTTS(text=profile.reply_message, lang=tts_lang, slow=False)
    tts.save(REPLY_AUDIO)

    return {
        "data": profile.model_dump(),
        "audio_path": str(REPLY_AUDIO),
    }
