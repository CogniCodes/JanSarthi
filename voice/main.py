import os
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, HTMLResponse
from pydantic import BaseModel

from voice_ai import REPLY_AUDIO, process_audio, process_transcript

VOICE_DIR = Path(__file__).resolve().parent
UPLOAD_PATH = VOICE_DIR / "user_input.wav"

app = FastAPI(title="JanSarthi voice intake")


@app.get("/", response_class=HTMLResponse)
def home():
    return (VOICE_DIR / "index.html").read_text(encoding="utf-8")


class TranscriptIn(BaseModel):
    transcript: str
    language_code: str = "en"


@app.get("/status")
def voice_status():
    return {
        "gemini_configured": bool(os.environ.get("GEMINI_API_KEY")),
        "env_var": "GEMINI_API_KEY",
    }


@app.post("/process-voice/")
async def process_voice_endpoint(
    file: UploadFile = File(...),
    language_code: str | None = Form(None),
):
    UPLOAD_PATH.write_bytes(await file.read())
    try:
        result = process_audio(str(UPLOAD_PATH), file.content_type or "audio/webm", language_code)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {
        "data": result["data"],
        "audio_url": "/reply-audio" if result.get("audio_path") else None,
    }


@app.post("/process-transcript")
async def process_transcript_endpoint(body: TranscriptIn):
    if not os.environ.get("GEMINI_API_KEY"):
        raise HTTPException(status_code=503, detail="GEMINI_API_KEY is not set")
    text = body.transcript.strip()
    if not text:
        raise HTTPException(status_code=400, detail="transcript is empty")
    try:
        result = process_transcript(text, body.language_code)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {
        "data": result["data"],
        "audio_url": "/reply-audio" if result.get("audio_path") else None,
    }


@app.get("/reply-audio")
def get_reply_audio():
    if not REPLY_AUDIO.exists():
        raise HTTPException(status_code=404, detail="No reply audio")
    return FileResponse(REPLY_AUDIO, media_type="audio/mpeg")
