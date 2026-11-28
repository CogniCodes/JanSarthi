import os
from google import genai
from google.genai import types
from pydantic import BaseModel
from gtts import gTTS

#made by Zairah
# Initialize Gemini Client
client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))

# Define the structured fields required for Member 2
class UserProfile(BaseModel):
    transcript: str
    language_code: str  # e.g., 'hi', 'ta', 'te', 'bn', 'en'
    age: int | None
    income: int | None
    state: str | None
    occupation: str | None
    is_complete: bool
    reply_message: str

def process_audio(audio_path: str) -> dict:
    with open(audio_path, "rb") as f:
        audio_bytes = f.read()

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

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=[
            types.Part.from_bytes(data=audio_bytes, mime_type="audio/wav"),
            prompt
        ],
        config={
            "response_mime_type": "application/json",
            "response_schema": UserProfile,
        },
    )

    profile: UserProfile = response.parsed

    # Convert the reply text back into spoken audio (TTS)
    supported_langs = ['hi', 'ta', 'te', 'bn', 'mr', 'gu', 'kn', 'ml', 'en']
    tts_lang = profile.language_code if profile.language_code in supported_langs else 'hi'
    
    reply_audio_path = "reply.mp3"
    tts = gTTS(text=profile.reply_message, lang=tts_lang, slow=False)
    tts.save(reply_audio_path)

    return {
        "data": profile.model_dump(),
        "audio_path": reply_audio_path
    }