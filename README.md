# JanSarthi — Normalized Backend

A SQLite schema + Flask API that replaces a single "everything" household
table with 13 normalized tables, plus the endpoints needed to drive a
questionnaire-style frontend.

## Run it (local dev)

```bash
pip install -r requirements.txt
cp .env.example .env   # fill in JANSARTHI_SECRET_KEY, CORS_ORIGINS
python app.py           # http://localhost:5000, creates instance/jansarthi.db on first run
```

For production deployment (Docker, Render, Railway, Fly.io, persistent
storage), see **DEPLOYMENT.md**. For the full endpoint reference with
example requests/responses, see **API_DOCUMENTATION.md**.

## File map

| File | Responsibility |
|---|---|
| `schema.sql` | All 13 tables, constraints, triggers |
| `db.py` | Connection handling, `transaction()` context manager |
| `validators.py` | Enum/shape validation shared by every endpoint |
| `auth.py` | `users` only — register, login, JWT, ownership checks |
| `households_api.py` | Household profile, progress save/resume, full-profile read, transactional submit |
| `family_api.py` | `family_members`, `member_income`, `member_financial_access` |
| `details_api.py` | `household_locations`, `government_documents`, `household_assets`, `loans`, `household_consents` |
| `schemes_api.py` | `government_schemes` (master catalogue) + `household_schemes` (benefits) |
| `recommendation_engine.py` | The model boundary — JSON in, JSON out, no DB access |
| `recommendations_api.py` | Assembles JSON, calls the engine, persists to `recommendations` |
| `app.py` | Blueprint wiring, CORS, error handlers |
| `steps.py` | The 9 questionnaire steps → table mapping (single source of truth) |
| `Dockerfile`, `Procfile`, `render.yaml` | Deployment configs — see DEPLOYMENT.md |
| `household_profile.py` | Builds the household JSON the rules engine scores |
| `profile_api.py` | Service-token profile and `/api/eligibility/match` for the chatbot |
| `data/schemes.json` | Scheme catalogue and eligibility rules |
| `Government-Scheme-Navigator/eligibility-engine/` | Rule matcher and direct `POST /match` server |
| `voice/` | Separate speech intake app. It does not replace `app.py`. |
| `backend/member5_chatbot/` | Telegram bot. It calls the household API over HTTPS. |

## Why these 13 tables, and why they're separate

- **`users`** holds nothing but login credentials and role. Authentication
  is **email + password only**: `email` is `NOT NULL UNIQUE` and is the
  sole login identifier; `phone_number` and `username` are optional
  profile fields that are never required at registration and are never
  used to authenticate. This table is never joined into household logic
  except to check ownership.
- **`households`** is 1:1 with `users` (`user_id UNIQUE`), created in the
  *same transaction* as the user row at registration — so "every
  registered user has a connected household" is a DB-level guarantee,
  not a convention the frontend has to honor. It also carries
  `current_step` / `completed_steps_json` / `questionnaire_status` so
  progress can be saved and resumed (`PUT /progress`), without a 14th
  table, since it's one row of workflow state, not a repeatable thing.
- **`family_members`** is the one-to-many child of `households`.
  `caste_category` lives here (per member), not on the household, as
  specified.
- **`member_income`** is split out from `family_members` so each member
  can have more than one income record (`income_source`
  primary/secondary) and so occupation/income can change over time
  independently of the person's demographic data. `households.total_household_income`
  is **never written directly by the API** — three triggers
  (`trg_income_recalc_*`) recompute it from `member_income` on every
  insert/update/delete, so it can't drift out of sync with the source data.
- **`household_locations`** supports unlimited rows per household, typed
  by `location_type` (`permanent` / `current` / `workplace`).
- **`government_documents`** stores only `is_available ∈ {Yes, No}` —
  no file path, no document number column exists in the schema at all,
  so there's nothing to accidentally populate with sensitive data. A
  generated `uniq_key` column makes `(household, member, document_type)`
  unique even though `member_id` is nullable (household-level documents
  like a ration card use `member_id IS NULL`).
- **`government_schemes`** is the master catalogue, with no foreign key
  back to any household — it's reference data an admin curates.
- **`household_schemes`** is the only table that is allowed to reference
  both a household and a scheme; it stores enrollment status, never a
  copy of the scheme's own text.
- **`loans`** and **`household_assets`** are both unlimited-per-household
  child tables, each with a `CHECK` (e.g. `outstanding_amount <= loan_amount`)
  enforced both in the API and at the DB layer.
- **`member_financial_access`** is one row per member (`UNIQUE member_id`)
  holding `has_bank_account` plus related flags (insurance, pension) —
  separate from `member_income` because it's account/product access, not
  earnings.
- **`household_consents`** is isolated from every other table on purpose:
  it's an audit trail (`consent_type`, `Yes`/`No`, timestamp, IP), keyed
  by `(household_id, consent_type)`, so you can always answer "did this
  household consent to X, and when" without it being entangled with
  questionnaire content.
- **`recommendations`** stores only what the AI model returned
  (`scheme_id`, `confidence_score`, `rationale`, `model_version`,
  `status`) — it has no write path except through `recommendations_api.py`,
  and nothing else in the schema depends on it.

## The 9 questionnaire steps

`steps.py` is the single source of truth mapping each frontend wizard
step to its table(s):

| # | Step key | Table(s) | Write endpoint |
|---|---|---|---|
| 1 | `household_profile` | `households` | `PATCH /api/households/<id>` |
| 2 | `family_members` | `family_members` | `POST /api/households/<id>/members` |
| 3 | `occupation_income` | `member_income` | `POST /api/households/<id>/members/<member_id>/income` |
| 4 | `location_details` | `household_locations` | `POST /api/households/<id>/locations` |
| 5 | `government_documents` | `government_documents` | `PUT /api/households/<id>/documents` |
| 6 | `financial_access` | `member_financial_access` | `PUT /api/households/<id>/members/<member_id>/financial-access` |
| 7 | `assets` | `household_assets` | `POST /api/households/<id>/assets` |
| 8 | `loans` | `loans` | `POST /api/households/<id>/loans` |
| 9 | `existing_schemes` | `household_schemes` | `POST /api/households/<id>/schemes` |

Consent (`household_consents`) and final submission (`POST /submit`) are
deliberately **not** counted among the 9 — consent is an always-available
action, and submission is the terminal step that the review screen
triggers once all 9 are done.

`GET /api/meta/questionnaire-steps` returns this table as JSON so the
frontend wizard reads step order/labels from the backend instead of
hardcoding them. `PUT /api/households/<id>/progress` rejects any
`current_step` or `completed_steps` value that isn't one of these 9 keys
(plus the terminal value `completed`).

**Draft save/retrieve** is verified two ways, not just by trusting the
frontend:
- `PUT .../progress` persists `current_step` / `completed_steps` /
  `questionnaire_status` on `households`, so returning to the app later
  resumes at the right step (`questionnaire_status` auto-flips
  `draft` → `in_progress` on first save).
- `GET /api/households/me`, `GET /api/households/<id>/full`, and the
  response of `PUT .../progress` all include a computed `step_status`
  array that independently counts rows in each step's mapped table(s) —
  so "is this step actually done" is derived from real data, not just
  from whatever the frontend last reported.

## Transactions

- **Registration** (`auth.py::register`): INSERT into `users` + INSERT
  into `households` happen inside one `transaction()` block, so a crash
  between the two can't leave a user without a household.
- **Final submission** (`households_api.py::submit_household`): validates
  (≥1 member, exactly one head of family, ≥1 location, data-collection
  consent = Yes) *before* opening the transaction, then flips
  `questionnaire_status` → `submitted` and stamps `submitted_at` inside
  `BEGIN IMMEDIATE … COMMIT`. A validation failure returns `422` with the
  list of problems and writes nothing.
- **Recommendation generation**: all rows returned by the model are
  inserted inside one transaction, so a partial set of recommendations
  never gets persisted.

`db.transaction()` wraps `BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK` and is
reusable anywhere else a future endpoint needs multi-table atomicity.

## The recommendation-model boundary

`recommendations_api.build_recommendation_input()` reads the normalized
tables and assembles a single plain `dict` (income, member demographics
and caste, Yes/No document flags, assets, loans, existing scheme
enrollments, and the active scheme catalogue). That dict — and only that
dict — is passed to `recommendation_engine.generate()`. The stub
implementation there is a few illustrative rules; swap its body for an
HTTP call to a real model service or a trained pipeline without touching
any other file. **The model process never receives a SQLite connection,
a household_id, or raw table rows** — just the JSON payload and nothing
more than it needs for matching.

## Security notes

- Passwords are hashed with `werkzeug.security.generate_password_hash`
  (PBKDF2); plaintext is never stored or logged.
- Auth is JWT (`HS256`, 12h expiry) via `Authorization: Bearer <token>`.
  `token_required` populates `g.user_id` / `g.role`; `assert_owns_household`
  ensures applicants can only read/write their own household (admins and
  field workers can access any, for verification workflows).
- Sensitive fields are minimized at the schema level rather than
  protected after the fact: no document numbers or file uploads exist
  anywhere in the schema (Yes/No only), and phone numbers / passwords
  never leave `auth.py`'s queries.
- Generic exception handler in `app.py` returns `{"error": "Internal
  server error"}` for anything unexpected — no stack traces or raw SQL
  errors reach the client.
- For data-at-rest protection beyond this (e.g. full-disk or column-level
  encryption of caste/income data), swap `sqlite3` for `sqlcipher3` in
  `db.py`'s `_connect()` — no other file needs to change, since every
  query goes through `get_db()`.
- CORS is configured via `flask-cors`, restricted to `/api/*` and to the
  origin(s) listed in the `CORS_ORIGINS` env var (comma-separated, no
  trailing slash). It defaults to `http://localhost:5173` (Vite's default
  dev port) if unset — set it explicitly in production.

## API summary

All endpoints except `/api/auth/register` and `/api/auth/login` require
`Authorization: Bearer <token>`. Request/response bodies are JSON.

See **API_DOCUMENTATION.md** for full request/response examples. Summary:

```
POST   /api/auth/register                                  {email, password, username?, phone_number?, household_head_name?}
POST   /api/auth/login                                      {email, password}
GET    /api/auth/me

GET    /api/meta/questionnaire-steps

GET    /api/households/me
PATCH  /api/households/<id>                                 {household_head_name}
PUT    /api/households/<id>/progress                        {current_step?, completed_steps?}
GET    /api/households/<id>/full
POST   /api/households/<id>/submit                          (transactional; validates readiness)

GET    /api/households/<id>/members
POST   /api/households/<id>/members
PATCH  /api/households/<id>/members/<member_id>
DELETE /api/households/<id>/members/<member_id>

GET    /api/households/<id>/members/<member_id>/income
POST   /api/households/<id>/members/<member_id>/income
PATCH  /api/households/<id>/members/<member_id>/income/<income_id>
DELETE /api/households/<id>/members/<member_id>/income/<income_id>

PUT    /api/households/<id>/members/<member_id>/financial-access

GET    /api/households/<id>/locations
POST   /api/households/<id>/locations
PATCH  /api/households/<id>/locations/<location_id>
DELETE /api/households/<id>/locations/<location_id>

GET    /api/households/<id>/documents
PUT    /api/households/<id>/documents                       {document_type, is_available: "Yes"|"No", member_id?}

GET    /api/households/<id>/assets
POST   /api/households/<id>/assets
DELETE /api/households/<id>/assets/<asset_id>

GET    /api/households/<id>/loans
POST   /api/households/<id>/loans
PATCH  /api/households/<id>/loans/<loan_id>
DELETE /api/households/<id>/loans/<loan_id>

GET    /api/households/<id>/consents
PUT    /api/households/<id>/consents                        {consent_type, consent_given: "Yes"|"No"}

GET    /api/schemes                                          (?category=, ?state=)
GET    /api/schemes/<scheme_id>
POST   /api/schemes                                          (admin only)
PATCH  /api/schemes/<scheme_id>                               (admin only)

GET    /api/households/<id>/schemes
POST   /api/households/<id>/schemes                           {scheme_id, enrollment_status, member_id?}
PATCH  /api/households/<id>/schemes/<household_scheme_id>
DELETE /api/households/<id>/schemes/<household_scheme_id>

POST   /api/households/<id>/recommendations/generate
GET    /api/households/<id>/recommendations
PATCH  /api/households/<id>/recommendations/<recommendation_id>   {status}

GET    /api/health
```
