"""
Centralised validation so every API blueprint rejects bad data the same
way, before it ever reaches SQLite. The DB-level CHECK constraints in
schema.sql are the last line of defence, not the first — validating here
lets us return clear 400 errors with field names instead of raw
sqlite3.IntegrityError text.
"""

YES_NO = {"Yes", "No"}

ENUMS = {
    "relation_to_head": {"self","spouse","son","daughter","father","mother",
                          "brother","sister","grandfather","grandmother","other"},
    "gender": {"male", "female", "other"},
    "marital_status": {"unmarried","married","widowed","divorced","separated"},
    "caste_category": {"General", "OBC", "SC", "ST", "Other"},
    "occupation_type": {"unemployed","farmer","agricultural_labour","daily_wage_labour",
                         "government_employee","private_employee","self_employed",
                         "business_owner","student","homemaker","retired","other"},
    "employer_type": {"government", "private", "self", "none"},
    "income_source": {"primary", "secondary"},
    "location_type": {"permanent", "current", "workplace"},
    "document_type": {"aadhaar","voter_id","pan_card","ration_card","bpl_card",
                       "income_certificate","caste_certificate","domicile_certificate",
                       "disability_certificate","mgnrega_job_card","birth_certificate"},
    "scheme_level": {"central", "state"},
    "category": {"health","education","housing","pension","agriculture","employment",
                 "financial_inclusion","social_welfare","other"},
    "enrollment_status": {"enrolled", "applied", "not_enrolled"},
    "loan_type": {"agriculture","personal","business","housing","education","gold","other"},
    "lender_type": {"bank","cooperative_society","microfinance","self_help_group",
                     "moneylender","other"},
    "repayment_status": {"active", "closed", "defaulted"},
    "bank_account_type": {"savings", "jan_dhan", "other"},
    "asset_type": {"land_agricultural","land_non_agricultural","house_pucca","house_kaccha",
                   "livestock","vehicle_two_wheeler","vehicle_four_wheeler","tractor","other"},
    "ownership_status": {"owned", "rented", "shared", "leased"},
    "consent_type": {"data_collection","data_sharing_for_scheme_matching",
                      "terms_and_conditions", "communication"},
    "questionnaire_status": {"draft", "in_progress", "submitted", "verified"},
    "recommendation_status": {"generated", "viewed", "applied", "dismissed"},
}


class ValidationError(Exception):
    def __init__(self, message, field=None):
        super().__init__(message)
        self.message = message
        self.field = field

    def to_dict(self):
        return {"error": self.message, "field": self.field}


def require_fields(data: dict, fields: list[str]):
    missing = [f for f in fields if data.get(f) in (None, "")]
    if missing:
        raise ValidationError(f"Missing required field(s): {', '.join(missing)}")


def check_enum(data: dict, field: str, required: bool = True):
    value = data.get(field)
    if value is None:
        if required:
            raise ValidationError(f"'{field}' is required", field)
        return
    allowed = ENUMS[field]
    if value not in allowed:
        raise ValidationError(
            f"'{field}' must be one of {sorted(allowed)}, got '{value}'", field
        )


def check_yes_no(data: dict, field: str, required: bool = True):
    value = data.get(field)
    if value is None:
        if required:
            raise ValidationError(f"'{field}' is required and must be 'Yes' or 'No'", field)
        return
    if value not in YES_NO:
        raise ValidationError(f"'{field}' must be 'Yes' or 'No', got '{value}'", field)


def check_non_negative_number(data: dict, field: str, required: bool = True):
    value = data.get(field)
    if value is None:
        if required:
            raise ValidationError(f"'{field}' is required", field)
        return
    if not isinstance(value, (int, float)) or isinstance(value, bool) or value < 0:
        raise ValidationError(f"'{field}' must be a non-negative number", field)


def check_pincode(data: dict, field: str = "pincode"):
    value = data.get(field)
    if value is None:
        return
    if not (isinstance(value, str) and len(value) == 6 and value.isdigit()):
        raise ValidationError("'pincode' must be a 6-digit string", field)
