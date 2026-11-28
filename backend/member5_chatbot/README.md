# Member 5: Telegram Chatbot & Application Guidance (`backend/member5_chatbot`)

## Setup & Local Run (VS Code)
1. Activate virtual environment: `.\venv\Scripts\Activate.ps1`
2. Install dependencies: `pip install -r backend/member5_chatbot/requirements.txt`
3. Copy `.env.example` to `.env` and set `TELEGRAM_BOT_TOKEN`.
4. Run automated tests: `pytest backend/member5_chatbot/tests/test_member5.py -v`
5. Start FastAPI + Telegram Bot: `uvicorn backend.member5_chatbot.main:app --reload --port 8005`
