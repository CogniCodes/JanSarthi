import os
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, HTMLResponse
from pydantic import BaseModel

from voice_ai import REPLY_AUDIO, process_audio_bytes, process_transcript

VOICE_DIR = Path(__file__).resolve().parent
MAX_AUDIO_BYTES = 8 * 1024 * 1024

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


def _voice_http_error(exc: Exception) -> HTTPException:
    if isinstance(exc, RuntimeError) and str(exc) == "Set GEMINI_API_KEY before using the voice module.":
        return HTTPException(status_code=503, detail="GEMINI_API_KEY is not set")
    if isinstance(exc, RuntimeError) and str(exc) == "The recording was empty.":
        return HTTPException(status_code=400, detail="The recording was empty")
    return HTTPException(status_code=502, detail="Voice transcription failed")


@app.post("/process-voice/")
async def process_voice_endpoint(
    file: UploadFile = File(...),
    language_code: str | None = Form(None),
):
    if not os.environ.get("GEMINI_API_KEY"):
        raise HTTPException(status_code=503, detail="GEMINI_API_KEY is not set")
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="The recording was empty")
    if len(audio_bytes) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="Recording is too large")
    try:
        result = process_audio_bytes(audio_bytes, file.content_type or "audio/webm", language_code)
    except Exception as exc:
        raise _voice_http_error(exc) from None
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
    except Exception as exc:
        raise _voice_http_error(exc) from None
    return {
        "data": result["data"],
        "audio_url": "/reply-audio" if result.get("audio_path") else None,
    }


@app.get("/reply-audio")
def get_reply_audio():
    if not REPLY_AUDIO.exists():
        raise HTTPException(status_code=404, detail="No reply audio")
    return FileResponse(REPLY_AUDIO, media_type="audio/mpeg")
