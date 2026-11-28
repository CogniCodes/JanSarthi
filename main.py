from fastapi import FastAPI, UploadFile, File
from fastapi.responses import HTMLResponse, FileResponse
import shutil
from voice_ai import process_audio

app = FastAPI()

@app.get("/", response_class=HTMLResponse)
def home():
    return open("index.html", encoding="utf-8").read()

@app.post("/process-voice/")
async def process_voice_endpoint(file: UploadFile = File(...)):
    temp_path = "user_input.wav"
    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    result = process_audio(temp_path)
    return {
        "data": result["data"],
        "audio_url": "/reply-audio"
    }

@app.get("/reply-audio")
def get_reply_audio():
    return FileResponse("reply.mp3", media_type="audio/mpeg")