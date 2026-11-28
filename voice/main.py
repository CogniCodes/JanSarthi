from pathlib import Path

from fastapi import FastAPI, File, UploadFile
from fastapi.responses import FileResponse, HTMLResponse

from voice_ai import REPLY_AUDIO, process_audio

VOICE_DIR = Path(__file__).resolve().parent
UPLOAD_PATH = VOICE_DIR / "user_input.wav"

app = FastAPI(title="JanSarthi voice intake")


@app.get("/", response_class=HTMLResponse)
def home():
    return (VOICE_DIR / "index.html").read_text(encoding="utf-8")


@app.post("/process-voice/")
async def process_voice_endpoint(file: UploadFile = File(...)):
    UPLOAD_PATH.write_bytes(await file.read())
    result = process_audio(str(UPLOAD_PATH), file.content_type or "audio/webm")
    return {
        "data": result["data"],
        "audio_url": "/reply-audio",
    }


@app.get("/reply-audio")
def get_reply_audio():
    return FileResponse(REPLY_AUDIO, media_type="audio/mpeg")
