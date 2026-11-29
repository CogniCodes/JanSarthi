import os
from pathlib import Path

from google import genai
from google.genai import types
from pydantic import BaseModel, Field

VOICE_DIR = Path(__file__).resolve().parent
REPLY_AUDIO = VOICE_DIR / "reply.mp3"

_client = None


class HouseholdPerson(BaseModel):
    name: str | None = None
    relationship: str | None = None
    age: int | None = None
    gender: str | None = None
    occupation: str | None = None


class UserProfile(BaseModel):
    transcript: str
    language_code: str  # e.g. 'hi', 'ta', 'te', 'bn', 'en'
    age: int | None = None
    income: int | None = None
    state: str | None = None
    occupation: str | None = None
    people: list[HouseholdPerson] = Field(default_factory=list)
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


SITE_LANGUAGE_CODES = ("en", "hi", "mr", "bn", "ta", "te", "gu", "kn", "ml", "or", "pa", "as")


def normalize_language(language_code: str | None) -> str:
    code = (language_code or "").split("-")[0].strip().lower()
    if code in SITE_LANGUAGE_CODES:
        return code
    return "en"


def save_reply_audio(text: str, language_code: str) -> str | None:
    """The browser speaks reply text. Do not synthesize an audio file on this path.

    gTTS fetches language data from Google with no timeout. That returns quickly for
    English and stalls for Hindi until the serverless platform drops the connection.
    """
    del text, language_code
    return None


LANGUAGE_NAMES = {
    "en": "English (India)",
    "hi": "Hindi",
    "mr": "Marathi",
    "bn": "Bengali",
    "ta": "Tamil",
    "te": "Telugu",
    "gu": "Gujarati",
    "kn": "Kannada",
    "ml": "Malayalam",
    "or": "Odia",
    "pa": "Punjabi",
    "as": "Assamese",
}

AUDIO_MIME_TYPES = {
    "audio/wav": "audio/wav",
    "audio/x-wav": "audio/wav",
    "audio/wave": "audio/wav",
    "audio/webm": "audio/webm",
    "video/webm": "audio/webm",
    "audio/mpeg": "audio/mp3",
    "audio/mp3": "audio/mp3",
    "audio/mp4": "audio/mp4",
    "audio/aac": "audio/aac",
    "audio/ogg": "audio/ogg",
    "audio/flac": "audio/flac",
    "audio/aiff": "audio/aiff",
    "audio/x-aiff": "audio/aiff",
}


def normalize_mime(mime_type: str | None) -> str:
    raw = (mime_type or "audio/wav").split(";")[0].strip().lower()
    return AUDIO_MIME_TYPES.get(raw, "audio/wav")


def _profile_prompt(language_code: str, transcript: str | None = None) -> str:
    language_name = LANGUAGE_NAMES.get(language_code, language_code)
    if transcript:
        source = f'The citizen already said: """{transcript}"""\n'
    else:
        source = (
            "Listen to the attached household recording. "
            f"Transcribe the spoken words exactly into 'transcript' in {language_name}.\n"
        )
    return f"""
    {source}The citizen selected language code '{language_code}' ({language_name}).
    The speech is in {language_name}. Transcribe it in {language_name}. Do not translate the transcript into English.
    1. Put the spoken words in 'transcript' in {language_name}. Keep an empty transcript only if the audio has no speech.
    2. Set language_code to '{language_code}'.
    3. Extract the speaker's 'age', annual household 'income' in INR, Indian 'state', and the speaker's 'occupation' when they were said.
       If income is given per month, convert it to an annual amount. Use null for anything that was not said.
    4. Fill 'people' with every person who was described, including the speaker. This list is the household member count.
       Put the speaker first with relationship "self".
       For each person, include only facts that were spoken:
       - name, copied as spoken
       - relationship in English: self, wife, husband, son, daughter, father, mother, brother, sister
       - age as an integer, or null
       - gender "Male" or "Female" only when it was stated or is clear from the relationship word, otherwise null
       - occupation in English (Farmer, Homemaker, Student, Labourer, and so on), or null
       Do not invent people, names, ages, genders, or jobs.
    5. Set 'is_complete' to True ONLY if all 4 speaker fields (age, income, state, occupation) are provided.
    6. Write a polite 'reply_message' in {language_name}:
       - If any of the 4 speaker fields are missing, ask for the missing details.
       - If people besides the speaker were described, confirm each person's name, relationship, and age.
       - If all 4 speaker fields are present, confirm the profile back to them.
    """


def _profile_from_response(response, fallback_transcript: str | None = None) -> UserProfile:
    parsed = getattr(response, "parsed", None)
    profile: UserProfile | None = None
    if isinstance(parsed, UserProfile):
        profile = parsed
    elif isinstance(parsed, BaseModel):
        profile = UserProfile.model_validate(parsed.model_dump())
    elif isinstance(parsed, dict):
        profile = UserProfile.model_validate(parsed)
    else:
        text = (getattr(response, "text", None) or "").strip()
        if text:
            profile = UserProfile.model_validate_json(text)
    if profile is None:
        raise RuntimeError("Voice transcription failed")
    if fallback_transcript and not (profile.transcript or "").strip():
        profile.transcript = fallback_transcript
    return profile


def _result_from_profile(profile: UserProfile, language_code: str) -> dict:
    data = profile.model_dump()
    data["language_code"] = normalize_language(language_code or profile.language_code)
    data["people"] = data.get("people") or []
    # speechSynthesis in the browser speaks reply_message. Skip gTTS so Hindi cannot hang the response.
    return {"data": data, "audio_path": save_reply_audio(profile.reply_message, data["language_code"])}


def _generate_profile(contents, fallback_transcript: str | None = None) -> UserProfile:
    response = get_client().models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=contents,
        config={
            "response_mime_type": "application/json",
            "response_schema": UserProfile,
        },
    )
    return _profile_from_response(response, fallback_transcript)


def process_transcript(transcript: str, language_code: str) -> dict:
    selected = normalize_language(language_code)
    profile = _generate_profile(_profile_prompt(selected, transcript), transcript)
    return _result_from_profile(profile, selected)


def process_audio_bytes(
    audio_bytes: bytes,
    mime_type: str = "audio/wav",
    language_code: str | None = None,
) -> dict:
    if not audio_bytes:
        raise RuntimeError("The recording was empty.")
    selected = normalize_language(language_code) if language_code else ""
    prompt = _profile_prompt(selected or "en", None)
    if not selected:
        prompt = (
            "The citizen did not select a language. Transcribe the attached audio in the language that is spoken, "
            "and set language_code to the matching short code "
            "(en, hi, mr, bn, ta, te, gu, kn, ml, or, pa, or as).\n"
        ) + prompt
    response_profile = _generate_profile(
        [
            types.Part.from_bytes(data=audio_bytes, mime_type=normalize_mime(mime_type)),
            prompt,
        ]
    )
    return _result_from_profile(response_profile, selected or response_profile.language_code)


def process_audio(audio_path: str, mime_type: str = "audio/wav", language_code: str | None = None) -> dict:
    with open(audio_path, "rb") as audio_file:
        audio_bytes = audio_file.read()
    return process_audio_bytes(audio_bytes, mime_type, language_code)
