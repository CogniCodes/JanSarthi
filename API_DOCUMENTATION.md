# JanSarthi Backend — API Documentation

Base URL: `{API_BASE_URL}` (see DEPLOYMENT.md for how to get one; this is
what your frontend's `VITE_API_BASE_URL` should point to, e.g.
`https://jansarthi-backend.onrender.com`).

All request/response bodies are JSON. All endpoints except
`/api/auth/register` and `/api/auth/login` require:

```
Authorization: Bearer <jwt_token>
```

Tokens expire after 12 hours (`HS256`). Applicants can only read/write
their own household; `admin` and `field_worker` roles can access any
household (for verification workflows) and are the only roles allowed
to write to the master scheme catalogue.

Error shape (consistent across all endpoints):
```json
{ "error": "human-readable message", "field": "optional_field_name" }
```

---

## Auth (`users` table only)

### `POST /api/auth/register`
Email + password only. No phone number or username required.

Request:
```json
{ "email": "ram.lal@example.com", "password": "a-strong-password", "household_head_name": "Ram Lal" }
```
Response `201`:
```json
{ "token": "eyJhbGciOi...", "user_id": 1 }
```
A linked, empty `households` row is created atomically with the user —
every registered user has exactly one household from this point on.

Errors: `400` missing email/password or invalid email or password < 8
chars; `409` email already registered.

### `POST /api/auth/login`
```json
{ "email": "ram.lal@example.com", "password": "a-strong-password" }
```
Response `200`: `{ "token": "...", "user_id": 1, "role": "applicant" }`
Errors: `401` invalid credentials, `403` account disabled.

### `GET /api/auth/me`
Returns the current user and their household's id/status/current step.

---

## Questionnaire step metadata

### `GET /api/meta/questionnaire-steps`
Returns the 9 steps in order, each with its backing table(s) and the
endpoint used to write to it. Drive your wizard's step list from this
rather than hardcoding it on the frontend.

---

## Household core

### `GET /api/households/me`
The caller's own household, including `completed_steps` and a computed
`step_status` array (see below).

### `PATCH /api/households/{household_id}`
```json
{ "household_head_name": "Ram Lal" }
```

### `PUT /api/households/{household_id}/progress`
Save-for-later. Call this whenever the user moves between steps or
clicks "Save & continue later".
```json
{ "current_step": "family_members", "completed_steps": ["household_profile"] }
```
`current_step` must be one of the 9 step keys or `"completed"`.
`completed_steps` must be a subset of the 9 step keys. Response includes
`step_status`, so the frontend can reconcile its local wizard state with
what the backend actually has recorded.

### `GET /api/households/{household_id}/full`
Aggregated read: household + all members (with their income, financial
access, documents) + locations + household-level documents + assets +
loans + existing schemes + consents + `step_status`. Use this to render
a review screen or to resume a draft in one call.

`step_status` (included in `me`, `full`, and `progress`'s response):
```json
[
  { "key": "family_members", "label": "Family Members", "order": 2,
    "tables": ["family_members"], "record_count": 3,
    "has_data": true, "marked_complete": true },
  ...
]
```
`has_data` is computed live from the database — it does not just trust
whatever the frontend last reported as complete.

### `POST /api/households/{household_id}/submit`
Final, transactional submission. Validates first (no partial writes on
failure):
- at least one family member
- exactly one member marked `is_head_of_family`
- at least one location
- `data_collection` consent recorded as `"Yes"`

`422` with a `details` array if any check fails; `409` if already
submitted; `200` with `{"status": "submitted", "household_id": ...}` on
success.

---

## Family members (`family_members`)

- `GET /api/households/{id}/members`
- `POST /api/households/{id}/members`
  ```json
  {
    "full_name": "Ram Lal", "relation_to_head": "self", "gender": "male",
    "date_of_birth": "1980-05-01", "marital_status": "married",
    "caste_category": "OBC", "education_level": "10th pass",
    "is_disabled": false, "is_head_of_family": true
  }
  ```
  `caste_category` is required and must be one of `General | OBC | SC | ST | Other`.
  Only one member per household may have `is_head_of_family: true` (`409` otherwise).
- `PATCH /api/households/{id}/members/{member_id}` — partial update, same fields.
- `DELETE /api/households/{id}/members/{member_id}` — cascades to that
  member's income, financial-access, and document rows.

## Occupation & income (`member_income`)

- `GET /api/households/{id}/members/{member_id}/income`
- `POST /api/households/{id}/members/{member_id}/income`
  ```json
  { "occupation_type": "farmer", "employer_type": "self", "income_source": "primary", "monthly_income": 8000, "is_seasonal": false }
  ```
  A member may have one `primary` and one `secondary` income record
  (`409` on a duplicate `income_source`). `households.total_household_income`
  is recalculated automatically by a DB trigger — never send it directly.
- `PATCH .../income/{income_id}`, `DELETE .../income/{income_id}`

## Financial access / bank account (`member_financial_access`)

- `PUT /api/households/{id}/members/{member_id}/financial-access`
  ```json
  { "has_bank_account": "Yes", "bank_account_type": "jan_dhan",
    "has_life_insurance": "No", "has_health_insurance": "No", "has_pension_enrollment": "No" }
  ```
  Create-or-replace (one row per member). `has_bank_account` is required
  and must be `"Yes"` or `"No"`.

## Locations (`household_locations`)

- `GET/POST /api/households/{id}/locations`
  ```json
  { "location_type": "permanent", "district": "Sehore", "state": "Madhya Pradesh",
    "village_or_town": "Ashta", "pincode": "466001", "is_rural": true }
  ```
  `location_type` ∈ `permanent | current | workplace`; a household may
  have any number of each.
- `PATCH/DELETE /api/households/{id}/locations/{location_id}`

## Government documents (`government_documents`)

- `GET /api/households/{id}/documents`
- `PUT /api/households/{id}/documents`
  ```json
  { "document_type": "aadhaar", "is_available": "Yes", "member_id": 3 }
  ```
  **`is_available` is always exactly `"Yes"` or `"No"` — there is no file
  upload field or document-number field anywhere in this schema.** Omit
  `member_id` for a household-level document (e.g. `ration_card`).
  Create-or-replace per `(household, member, document_type)`.

## Assets (`household_assets`)

- `GET/POST /api/households/{id}/assets`
  ```json
  { "asset_type": "land_agricultural", "ownership_status": "owned", "quantity_or_area": 2.5, "unit": "acres", "estimated_value": 500000 }
  ```
- `DELETE /api/households/{id}/assets/{asset_id}`

## Loans (`loans`)

- `GET/POST /api/households/{id}/loans`
  ```json
  { "loan_type": "agriculture", "lender_type": "bank", "loan_amount": 50000, "outstanding_amount": 30000, "interest_rate_pct": 7.5, "loan_taken_date": "2024-03-01" }
  ```
  `outstanding_amount` cannot exceed `loan_amount` (`400` otherwise).
- `PATCH /api/households/{id}/loans/{loan_id}` — update `outstanding_amount`, `interest_rate_pct`, `repayment_status`.
- `DELETE /api/households/{id}/loans/{loan_id}`

## Government schemes — master catalogue (`government_schemes`)

- `GET /api/schemes?category=&state=` — any authenticated user.
- `GET /api/schemes/{scheme_id}`
- `POST /api/schemes` — **admin only**.
  ```json
  { "scheme_name": "Pradhan Mantri Jan Dhan Yojana", "scheme_level": "central", "category": "financial_inclusion" }
  ```
- `PATCH /api/schemes/{scheme_id}` — **admin only**.

## Existing benefits (`household_schemes`)

- `GET /api/households/{id}/schemes`
- `POST /api/households/{id}/schemes`
  ```json
  { "scheme_id": 1, "enrollment_status": "enrolled", "enrollment_date": "2023-01-15", "member_id": 3 }
  ```
  `scheme_id` must exist in the master catalogue (`404` otherwise).
- `PATCH/DELETE /api/households/{id}/schemes/{household_scheme_id}`

## Consent (`household_consents`)

- `GET /api/households/{id}/consents`
- `PUT /api/households/{id}/consents`
  ```json
  { "consent_type": "data_collection", "consent_given": "Yes" }
  ```
  `consent_type` ∈ `data_collection | data_sharing_for_scheme_matching | terms_and_conditions | communication`.
  Stored with a server-side timestamp and the requester's IP; create-or-replace per `(household, consent_type)`.

## AI recommendations (`recommendations`)

- `POST /api/households/{id}/recommendations/generate` — backend builds
  a JSON profile from the normalized tables and calls
  `recommendation_engine.generate()` (currently the rules-based stub;
  swap its implementation for your real model without touching any
  other file — see README's "recommendation-model boundary" section).
  Response: `{ "generated_count": N, "model_version": "..." }`.
- `GET /api/households/{id}/recommendations` — list, newest/highest-confidence first.
- `PATCH /api/households/{id}/recommendations/{recommendation_id}`
  ```json
  { "status": "applied" }
  ```
  `status` ∈ `viewed | applied | dismissed`.

## Misc

- `GET /api/health` → `{ "status": "ok" }` — no auth required; use this as your platform's health-check path.
