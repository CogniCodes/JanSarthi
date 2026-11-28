"""
The single source of truth for how the 9 frontend questionnaire steps
map onto the normalized schema. `households_api.save_progress` validates
`current_step` / `completed_steps` against STEP_KEYS, and
GET /api/meta/questionnaire-steps exposes this list so the frontend
wizard and the backend can never drift out of sync about step names.

Consent and final submission are deliberately NOT one of the 9 data
steps: consent is its own always-available action (`PUT /consents`),
and submission is the terminal action (`POST /submit`) that the review
step triggers once all 9 are complete.
"""

QUESTIONNAIRE_STEPS = [
    {
        "key": "household_profile",
        "order": 1,
        "label": "Household Profile",
        "tables": ["households"],
        "endpoint": "PATCH /api/households/<id>",
    },
    {
        "key": "family_members",
        "order": 2,
        "label": "Family Members",
        "tables": ["family_members"],
        "endpoint": "POST /api/households/<id>/members",
    },
    {
        "key": "occupation_income",
        "order": 3,
        "label": "Occupation & Income",
        "tables": ["member_income"],
        "endpoint": "POST /api/households/<id>/members/<member_id>/income",
    },
    {
        "key": "location_details",
        "order": 4,
        "label": "Location Details",
        "tables": ["household_locations"],
        "endpoint": "POST /api/households/<id>/locations",
    },
    {
        "key": "government_documents",
        "order": 5,
        "label": "Government Documents",
        "tables": ["government_documents"],
        "endpoint": "PUT /api/households/<id>/documents",
    },
    {
        "key": "financial_access",
        "order": 6,
        "label": "Bank Account & Financial Access",
        "tables": ["member_financial_access"],
        "endpoint": "PUT /api/households/<id>/members/<member_id>/financial-access",
    },
    {
        "key": "assets",
        "order": 7,
        "label": "Household Assets",
        "tables": ["household_assets"],
        "endpoint": "POST /api/households/<id>/assets",
    },
    {
        "key": "loans",
        "order": 8,
        "label": "Loans",
        "tables": ["loans"],
        "endpoint": "POST /api/households/<id>/loans",
    },
    {
        "key": "existing_schemes",
        "order": 9,
        "label": "Existing Government Schemes",
        "tables": ["household_schemes"],
        "endpoint": "POST /api/households/<id>/schemes",
    },
]

STEP_KEYS = {s["key"] for s in QUESTIONNAIRE_STEPS}

# current_step can also be these two terminal/pre-start values.
EXTRA_CURRENT_STEP_VALUES = {"completed"}
VALID_CURRENT_STEPS = STEP_KEYS | EXTRA_CURRENT_STEP_VALUES
