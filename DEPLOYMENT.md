# Deploying the JanSarthi Backend

## Why you need to run this deploy step yourself

This backend was built and fully tested (registration, questionnaire
steps, draft save/resume, submission transaction, recommendations, CORS)
inside a sandboxed development environment that has no inbound
networking and no credentials for any hosting provider — it cannot expose
a publicly reachable URL on its own. What follows is a deployment-ready
package (`Dockerfile`, `Procfile`, `render.yaml`, `.env.example`) plus
exact steps so you can get a live `https://` URL in a few minutes using
your own hosting account. Paste any error you hit back here and I'll
help you fix it.

The app needs exactly two things from whatever host you pick:
1. **A persistent disk/volume** — SQLite is a single file; without
   persistent storage your data is wiped on every redeploy or restart.
2. **Environment variables**: `JANSARTHI_SECRET_KEY`, `CORS_ORIGINS`,
   `JANSARTHI_DB_PATH` (pointed at the persistent disk's mount path).

---

## Option A — Render.com (easiest, free tier available)

1. Push this folder to a GitHub repo.
2. In Render: **New → Blueprint**, point it at the repo. Render reads
   `render.yaml` automatically and provisions:
   - a Docker web service with a health check at `/api/health`
   - a 1 GB persistent disk mounted at `/data`
   - an auto-generated `JANSARTHI_SECRET_KEY`
3. Edit the `CORS_ORIGINS` env var in the Render dashboard to your real
   frontend origin (e.g. `https://jansarthi.vercel.app`). Comma-separate
   multiple origins, no trailing slashes.
4. Deploy. Render gives you a URL like `https://jansarthi-backend.onrender.com`.
   - **API Base URL**: `https://jansarthi-backend.onrender.com/api`
   - **Health check**: `https://jansarthi-backend.onrender.com/api/health`

## Option B — Railway

1. Push to GitHub, then **New Project → Deploy from GitHub repo** in Railway.
2. Railway auto-detects the `Procfile`. Add a **Volume**, mount it at
   `/data`.
3. Set env vars: `JANSARTHI_SECRET_KEY` (generate with
   `python -c "import secrets; print(secrets.token_hex(32))"`),
   `JANSARTHI_DB_PATH=/data/jansarthi.db`, `CORS_ORIGINS=<your frontend origin>`.
4. Railway assigns a public domain under **Settings → Networking → Generate Domain**.

## Option C — Fly.io

```bash
fly launch --no-deploy          # creates fly.toml, pick a region
fly volumes create jansarthi_data --size 1
```
Add to the generated `fly.toml`:
```toml
[mounts]
  source = "jansarthi_data"
  destination = "/data"

[env]
  JANSARTHI_DB_PATH = "/data/jansarthi.db"
```
```bash
fly secrets set JANSARTHI_SECRET_KEY=$(python -c "import secrets; print(secrets.token_hex(32))")
fly secrets set CORS_ORIGINS=https://your-frontend-domain.example
fly deploy
```
Fly gives you `https://<app-name>.fly.dev`.

## Option D — Your own VM / server

```bash
docker build -t jansarthi-backend .
docker run -d -p 8000:8000 \
  -e JANSARTHI_SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_hex(32))") \
  -e CORS_ORIGINS=https://your-frontend-domain.example \
  -e JANSARTHI_DB_PATH=/data/jansarthi.db \
  -v jansarthi_data:/data \
  jansarthi-backend
```
Put nginx/Caddy in front for TLS, or use a provider's managed TLS.

---

## Other modules in this repo

The Render/Docker service above is only the household API (`app.py`).
These teammates' pieces run separately and were merged beside it:

| Module | Where | How to run |
|---|---|---|
| Household API | `app.py` | `python app.py` (port 5000). This is what `DEPLOYMENT.md` publishes. |
| Eligibility engine | `Government-Scheme-Navigator/eligibility-engine/app.py` | `python app.py` from that folder (port 5001). `POST /match` with a household profile. The household API already calls this matcher in-process, so production does not need this second server. |
| Voice intake | `voice/` | `pip install -r voice/requirements.txt`, set `GEMINI_API_KEY`, then `uvicorn main:app --app-dir voice --port 8002`. Do not replace `app.py` with the voice app. |
| Telegram chatbot | `backend/member5_chatbot/` | Its own FastAPI process. Point `WEBSITE_API_BASE_URL` and `ELIGIBILITY_API_BASE_URL` at `https://<your-deployed-domain>` and set both secrets to the same value as `JANSARTHI_SERVICE_TOKEN`. Set `USE_MOCK_WEBSITE_API` and `USE_MOCK_ELIGIBILITY_API` to `false` only after that HTTPS URL exists. The bot refuses plain `http://` URLs. |
| Website UI | `index.html`, `package.json` | `npm install` then `npm run dev` once `src/main.tsx` is in the repo. The frontend branch did not include the React source, so the Vite app cannot start yet. |

`JANSARTHI_SERVICE_TOKEN` is the Bearer token for `GET /api/users/profile` and `POST /api/eligibility/match`. Citizen login still uses the JWT from `POST /api/auth/login`. Login now also returns `success` and `user` for the chatbot, plus the existing `token`.

Scheme rules are read from `data/schemes.json`. Saved recommendations link to a row in `government_schemes` only when `scheme_code` (or the scheme name) matches. The household database does not yet import that catalogue, so `scheme_id` can be null until those rows exist. The scheme text is still stored in `rationale`.

## After deploying: connect the frontend

```
# frontend/.env
VITE_API_BASE_URL=https://<your-deployed-domain>/api
```

Smoke-test from your machine:
```bash
curl https://<your-deployed-domain>/api/health
# {"status":"ok"}

curl -X POST https://<your-deployed-domain>/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"testpassword123"}'
```

## Local test of the exact production image

```bash
docker build -t jansarthi-backend .
docker run -p 8000:8000 -e JANSARTHI_SECRET_KEY=localtest -e CORS_ORIGINS=http://localhost:5173 jansarthi-backend
curl http://localhost:8000/api/health
```

## Scaling notes

- `gunicorn` is configured with **1 worker, 4 threads**. This is
  deliberate: SQLite serializes writers, so multiple worker *processes*
  writing to the same file need care, while threads within one process
  share the app's connection-per-request pattern safely. WAL mode
  (already enabled in `db.py`) lets reads proceed concurrently with a
  write.
- If you outgrow single-instance SQLite (heavy concurrent write load,
  need for horizontal scaling, multi-region), migrate `db.py`'s
  `_connect()` to Postgres (e.g. via `psycopg`) — every other file reads
  and writes through `get_db()` / `transaction()`, so the blast radius of
  that migration is contained to `db.py` and the small number of
  SQLite-specific constructs in `schema.sql` (the `uniq_key` generated
  columns, `datetime('now')`, `AUTOINCREMENT`).
- Always back up the SQLite file/volume on a schedule — it is your only
  copy of household data.
