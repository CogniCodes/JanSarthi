-- =====================================================================
-- JanSarthi — Normalized SQLite Schema
-- =====================================================================
-- Design principles:
--   * One table = one concern (auth, household, members, income,
--     locations, documents, master schemes, benefits, loans,
--     financial access, assets, consent, recommendations).
--   * Yes/No availability fields are stored as TEXT CHECK('Yes','No'),
--     never as uploaded files or document numbers.
--   * Every repeatable real-world thing (member, location, document,
--     loan, asset, scheme-enrollment, recommendation) lives in its own
--     child table keyed by household_id / member_id so a household can
--     have many of each.
--   * household_income is NEVER entered directly — it is derived from
--     member_income via trigger, so it can't drift from source data.
-- =====================================================================

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------
-- 1. USERS — authentication only. No household/questionnaire data here.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    user_id         INTEGER PRIMARY KEY AUTOINCREMENT,
    email           TEXT NOT NULL UNIQUE,
    username        TEXT UNIQUE,
    phone_number    TEXT UNIQUE,                -- optional; NOT used for login
    password_hash   TEXT NOT NULL,              -- never store plaintext
    role            TEXT NOT NULL DEFAULT 'applicant'
                        CHECK (role IN ('applicant', 'field_worker', 'admin')),
    is_active       INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------
-- 2. HOUSEHOLDS — exactly one per user (1:1), created at registration.
--    Carries questionnaire workflow state so progress can be resumed,
--    and a cached, trigger-maintained total_household_income.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS households (
    household_id        INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id              INTEGER NOT NULL UNIQUE
                            REFERENCES users(user_id) ON DELETE CASCADE,
    household_head_name  TEXT,
    questionnaire_status TEXT NOT NULL DEFAULT 'draft'
                            CHECK (questionnaire_status IN
                                ('draft', 'in_progress', 'submitted', 'verified')),
    current_step         TEXT NOT NULL DEFAULT 'household_profile',
    completed_steps_json TEXT NOT NULL DEFAULT '[]',  -- JSON array of step names
    total_household_income REAL NOT NULL DEFAULT 0 CHECK (total_household_income >= 0),
    lpg_connection        TEXT,                 -- none, one, or more than one
    ration_card_category  TEXT,                 -- APL, BPL, Antyodaya, Priority Household, or none
    submitted_at          TEXT,
    created_at             TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TRIGGER IF NOT EXISTS trg_households_updated_at
AFTER UPDATE ON households
BEGIN
    UPDATE households SET updated_at = datetime('now') WHERE household_id = NEW.household_id;
END;

-- ---------------------------------------------------------------------
-- 3. FAMILY_MEMBERS — many per household. Caste/category lives here,
--    per member, as required (not a single household-level field).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS family_members (
    member_id          INTEGER PRIMARY KEY AUTOINCREMENT,
    household_id       INTEGER NOT NULL
                            REFERENCES households(household_id) ON DELETE CASCADE,
    full_name          TEXT NOT NULL,
    relation_to_head   TEXT NOT NULL
                            CHECK (relation_to_head IN
                                ('self','spouse','son','daughter','father','mother',
                                 'brother','sister','grandfather','grandmother','other')),
    gender             TEXT NOT NULL CHECK (gender IN ('male','female','other')),
    date_of_birth      TEXT,                     -- ISO date; age derived, not stored
    marital_status     TEXT CHECK (marital_status IN
                                ('unmarried','married','widowed','divorced','separated')),
    caste_category     TEXT NOT NULL
                            CHECK (caste_category IN ('General','OBC','SC','ST','Other')),
    education_level    TEXT,
    is_disabled        INTEGER NOT NULL DEFAULT 0 CHECK (is_disabled IN (0,1)),
    disability_percentage REAL CHECK (disability_percentage IS NULL OR (disability_percentage >= 0 AND disability_percentage <= 100)),
    pregnancy_status   TEXT,
    is_head_of_family  INTEGER NOT NULL DEFAULT 0 CHECK (is_head_of_family IN (0,1)),
    created_at         TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at         TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_family_members_household ON family_members(household_id);

CREATE TRIGGER IF NOT EXISTS trg_family_members_updated_at
AFTER UPDATE ON family_members
BEGIN
    UPDATE family_members SET updated_at = datetime('now') WHERE member_id = NEW.member_id;
END;

-- ---------------------------------------------------------------------
-- 4. MEMBER_INCOME — occupation + income kept separate per member;
--    a member may have more than one income source (primary/secondary).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS member_income (
    income_id        INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id        INTEGER NOT NULL
                        REFERENCES family_members(member_id) ON DELETE CASCADE,
    occupation_type  TEXT NOT NULL CHECK (occupation_type IN
                        ('unemployed','farmer','agricultural_labour','daily_wage_labour',
                         'government_employee','private_employee','self_employed',
                         'business_owner','student','homemaker','retired','other')),
    employer_type    TEXT CHECK (employer_type IN
                        ('government','private','self','none')),
    income_source    TEXT NOT NULL DEFAULT 'primary' CHECK (income_source IN ('primary','secondary')),
    monthly_income   REAL NOT NULL DEFAULT 0 CHECK (monthly_income >= 0),
    is_seasonal      INTEGER NOT NULL DEFAULT 0 CHECK (is_seasonal IN (0,1)),
    created_at       TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at       TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (member_id, income_source)
);

CREATE INDEX IF NOT EXISTS idx_member_income_member ON member_income(member_id);

-- Household income is DERIVED, never hand-entered. Recompute on any change.
CREATE TRIGGER IF NOT EXISTS trg_income_recalc_insert
AFTER INSERT ON member_income
BEGIN
    UPDATE households
    SET total_household_income = (
        SELECT COALESCE(SUM(mi.monthly_income), 0)
        FROM member_income mi
        JOIN family_members fm ON fm.member_id = mi.member_id
        WHERE fm.household_id = (SELECT household_id FROM family_members WHERE member_id = NEW.member_id)
    )
    WHERE household_id = (SELECT household_id FROM family_members WHERE member_id = NEW.member_id);
END;

CREATE TRIGGER IF NOT EXISTS trg_income_recalc_update
AFTER UPDATE ON member_income
BEGIN
    UPDATE households
    SET total_household_income = (
        SELECT COALESCE(SUM(mi.monthly_income), 0)
        FROM member_income mi
        JOIN family_members fm ON fm.member_id = mi.member_id
        WHERE fm.household_id = (SELECT household_id FROM family_members WHERE member_id = NEW.member_id)
    )
    WHERE household_id = (SELECT household_id FROM family_members WHERE member_id = NEW.member_id);
END;

CREATE TRIGGER IF NOT EXISTS trg_income_recalc_delete
AFTER DELETE ON member_income
BEGIN
    UPDATE households
    SET total_household_income = (
        SELECT COALESCE(SUM(mi.monthly_income), 0)
        FROM member_income mi
        JOIN family_members fm ON fm.member_id = mi.member_id
        WHERE fm.household_id = (SELECT household_id FROM family_members WHERE member_id = OLD.member_id)
    )
    WHERE household_id = (SELECT household_id FROM family_members WHERE member_id = OLD.member_id);
END;

-- ---------------------------------------------------------------------
-- 5. HOUSEHOLD_LOCATIONS — many per household (permanent/current/workplace).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS household_locations (
    location_id    INTEGER PRIMARY KEY AUTOINCREMENT,
    household_id   INTEGER NOT NULL
                        REFERENCES households(household_id) ON DELETE CASCADE,
    location_type  TEXT NOT NULL CHECK (location_type IN ('permanent','current','workplace')),
    address_line1  TEXT,
    address_line2  TEXT,
    village_or_town TEXT,
    tehsil         TEXT,
    district       TEXT NOT NULL,
    state          TEXT NOT NULL,
    pincode        TEXT CHECK (pincode IS NULL OR (length(pincode) = 6 AND pincode GLOB '[0-9]*')),
    is_rural       INTEGER CHECK (is_rural IN (0,1)),
    created_at     TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_locations_household ON household_locations(household_id);

-- ---------------------------------------------------------------------
-- 6. GOVERNMENT_DOCUMENTS — Yes/No availability only. Can be tied to a
--    household (e.g. ration card) or a specific member (e.g. Aadhaar).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS government_documents (
    document_id     INTEGER PRIMARY KEY AUTOINCREMENT,
    household_id    INTEGER NOT NULL
                        REFERENCES households(household_id) ON DELETE CASCADE,
    member_id       INTEGER REFERENCES family_members(member_id) ON DELETE CASCADE,
    document_type   TEXT NOT NULL CHECK (document_type IN
                        ('aadhaar','voter_id','pan_card','ration_card','bpl_card',
                         'income_certificate','caste_certificate','domicile_certificate',
                         'disability_certificate','mgnrega_job_card','birth_certificate')),
    is_available    TEXT NOT NULL CHECK (is_available IN ('Yes','No')),
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
    -- a generated key that collapses NULL member_id to 0 so uniqueness
    -- also applies to household-level documents (member_id IS NULL)
    uniq_key        TEXT GENERATED ALWAYS AS
                        (household_id || ':' || COALESCE(member_id, 0) || ':' || document_type) VIRTUAL,
    UNIQUE (uniq_key)
);

CREATE INDEX IF NOT EXISTS idx_documents_household ON government_documents(household_id);
CREATE INDEX IF NOT EXISTS idx_documents_member ON government_documents(member_id);

-- ---------------------------------------------------------------------
-- 7. GOVERNMENT_SCHEMES — master catalogue, independent of any household.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS government_schemes (
    scheme_id            INTEGER PRIMARY KEY AUTOINCREMENT,
    scheme_name          TEXT NOT NULL UNIQUE,
    scheme_code          TEXT UNIQUE,
    scheme_level         TEXT NOT NULL CHECK (scheme_level IN ('central','state')),
    state_name           TEXT,                 -- NULL for central schemes
    department           TEXT,
    category             TEXT CHECK (category IN
                            ('health','education','housing','pension','agriculture',
                             'employment','financial_inclusion','social_welfare','other')),
    description          TEXT,
    eligibility_summary  TEXT,
    benefit_summary      TEXT,
    official_url         TEXT,
    is_active            INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
    created_at           TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at           TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------
-- 8. HOUSEHOLD_SCHEMES — existing/applied benefits, referencing the
--    master catalogue (never duplicating scheme text into the household).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS household_schemes (
    household_scheme_id INTEGER PRIMARY KEY AUTOINCREMENT,
    household_id         INTEGER NOT NULL
                            REFERENCES households(household_id) ON DELETE CASCADE,
    scheme_id             INTEGER NOT NULL
                            REFERENCES government_schemes(scheme_id) ON DELETE RESTRICT,
    member_id             INTEGER REFERENCES family_members(member_id) ON DELETE CASCADE,
    enrollment_status     TEXT NOT NULL CHECK (enrollment_status IN
                            ('enrolled','applied','not_enrolled')),
    enrollment_date       TEXT,
    notes                 TEXT,
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at            TEXT NOT NULL DEFAULT (datetime('now')),
    uniq_key              TEXT GENERATED ALWAYS AS
                            (household_id || ':' || scheme_id || ':' || COALESCE(member_id, 0)) VIRTUAL,
    UNIQUE (uniq_key)
);

CREATE INDEX IF NOT EXISTS idx_hh_schemes_household ON household_schemes(household_id);
CREATE INDEX IF NOT EXISTS idx_hh_schemes_scheme ON household_schemes(scheme_id);

-- ---------------------------------------------------------------------
-- 9. LOANS — many per household.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS loans (
    loan_id             INTEGER PRIMARY KEY AUTOINCREMENT,
    household_id        INTEGER NOT NULL
                            REFERENCES households(household_id) ON DELETE CASCADE,
    member_id            INTEGER REFERENCES family_members(member_id) ON DELETE SET NULL,
    loan_type            TEXT NOT NULL CHECK (loan_type IN
                            ('agriculture','personal','business','housing','education','gold','other')),
    lender_type          TEXT NOT NULL CHECK (lender_type IN
                            ('bank','cooperative_society','microfinance','self_help_group',
                             'moneylender','other')),
    loan_amount          REAL NOT NULL CHECK (loan_amount >= 0),
    outstanding_amount   REAL NOT NULL DEFAULT 0 CHECK (outstanding_amount >= 0),
    interest_rate_pct    REAL CHECK (interest_rate_pct IS NULL OR interest_rate_pct >= 0),
    loan_taken_date      TEXT,
    repayment_status     TEXT NOT NULL DEFAULT 'active'
                            CHECK (repayment_status IN ('active','closed','defaulted')),
    created_at           TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at           TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK (outstanding_amount <= loan_amount)
);

CREATE INDEX IF NOT EXISTS idx_loans_household ON loans(household_id);

-- ---------------------------------------------------------------------
-- 10. MEMBER_FINANCIAL_ACCESS — bank account + other financial inclusion
--     flags, one row per relevant member.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS member_financial_access (
    access_id              INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id              INTEGER NOT NULL UNIQUE
                                REFERENCES family_members(member_id) ON DELETE CASCADE,
    has_bank_account       TEXT NOT NULL CHECK (has_bank_account IN ('Yes','No')),
    bank_account_type      TEXT CHECK (bank_account_type IN ('savings','jan_dhan','other')),
    has_life_insurance     TEXT NOT NULL DEFAULT 'No' CHECK (has_life_insurance IN ('Yes','No')),
    has_health_insurance   TEXT NOT NULL DEFAULT 'No' CHECK (has_health_insurance IN ('Yes','No')),
    has_pension_enrollment TEXT NOT NULL DEFAULT 'No' CHECK (has_pension_enrollment IN ('Yes','No')),
    created_at             TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------
-- 11. HOUSEHOLD_ASSETS — many per household.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS household_assets (
    asset_id            INTEGER PRIMARY KEY AUTOINCREMENT,
    household_id         INTEGER NOT NULL
                            REFERENCES households(household_id) ON DELETE CASCADE,
    asset_type            TEXT NOT NULL CHECK (asset_type IN
                            ('land_agricultural','land_non_agricultural','house_pucca',
                             'house_kaccha','livestock','vehicle_two_wheeler',
                             'vehicle_four_wheeler','tractor','other')),
    ownership_status      TEXT NOT NULL CHECK (ownership_status IN
                            ('owned','rented','shared','leased')),
    quantity_or_area      REAL CHECK (quantity_or_area IS NULL OR quantity_or_area >= 0),
    unit                  TEXT,                 -- e.g. acres, sqft, count
    estimated_value       REAL CHECK (estimated_value IS NULL OR estimated_value >= 0),
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_assets_household ON household_assets(household_id);

-- ---------------------------------------------------------------------
-- 12. HOUSEHOLD_CONSENTS — stored separately from questionnaire data.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS household_consents (
    consent_id        INTEGER PRIMARY KEY AUTOINCREMENT,
    household_id       INTEGER NOT NULL
                            REFERENCES households(household_id) ON DELETE CASCADE,
    user_id             INTEGER NOT NULL
                            REFERENCES users(user_id) ON DELETE CASCADE,
    consent_type        TEXT NOT NULL CHECK (consent_type IN
                            ('data_collection','data_sharing_for_scheme_matching',
                             'terms_and_conditions','communication')),
    consent_given       TEXT NOT NULL CHECK (consent_given IN ('Yes','No')),
    consent_version     TEXT NOT NULL DEFAULT 'v1',
    ip_address          TEXT,
    consent_timestamp   TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (household_id, consent_type)
);

-- ---------------------------------------------------------------------
-- 13. RECOMMENDATIONS — AI-generated output only. The model never writes
--     here directly; the backend persists what it returns.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS recommendations (
    recommendation_id  INTEGER PRIMARY KEY AUTOINCREMENT,
    household_id        INTEGER NOT NULL
                            REFERENCES households(household_id) ON DELETE CASCADE,
    scheme_id            INTEGER REFERENCES government_schemes(scheme_id) ON DELETE SET NULL,
    member_id            INTEGER REFERENCES family_members(member_id) ON DELETE SET NULL,
    confidence_score     REAL CHECK (confidence_score >= 0 AND confidence_score <= 1),
    rationale            TEXT,               -- model's explanation (plain text / JSON string)
    model_version        TEXT NOT NULL,
    status                TEXT NOT NULL DEFAULT 'generated'
                            CHECK (status IN ('generated','viewed','applied','dismissed')),
    generated_at          TEXT NOT NULL DEFAULT (datetime('now')),
    created_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_recommendations_household ON recommendations(household_id);
