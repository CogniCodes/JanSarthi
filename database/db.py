
import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "database" / "schemes_master.db"


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def create_tables():
    conn = get_connection()
    cursor = conn.cursor()

    # 1. MAIN SCHEMES
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS schemes (
        scheme_id INTEGER PRIMARY KEY AUTOINCREMENT,
        scheme_code TEXT UNIQUE NOT NULL,
        scheme_name TEXT NOT NULL,
        description TEXT,
        category TEXT,
        subcategory TEXT,
        government_level TEXT,
        applicable_states TEXT,
        ministry TEXT,
        target_beneficiaries TEXT,
        scheme_status TEXT DEFAULT 'active',
        application_url TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT
    )
    """)

    # 2. ELIGIBILITY RULES
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS eligibility_rules (
        rule_id INTEGER PRIMARY KEY AUTOINCREMENT,
        scheme_id INTEGER NOT NULL,
        rule_group INTEGER DEFAULT 1,
        rule_type TEXT NOT NULL,
        operator TEXT,
        rule_value TEXT,
        is_mandatory INTEGER DEFAULT 1,
        description TEXT,

        FOREIGN KEY (scheme_id)
        REFERENCES schemes(scheme_id)
        ON DELETE CASCADE
    )
    """)

    # 3. SCHEME BENEFITS
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS scheme_benefits (
        benefit_id INTEGER PRIMARY KEY AUTOINCREMENT,
        scheme_id INTEGER NOT NULL,
        benefit_type TEXT,
        benefit_description TEXT,
        benefit_amount REAL,
        benefit_frequency TEXT,

        FOREIGN KEY (scheme_id)
        REFERENCES schemes(scheme_id)
        ON DELETE CASCADE
    )
    """)

    # 4. REQUIRED DOCUMENTS
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS scheme_documents (
        document_id INTEGER PRIMARY KEY AUTOINCREMENT,
        scheme_id INTEGER NOT NULL,
        document_name TEXT NOT NULL,
        is_mandatory INTEGER DEFAULT 1,
        notes TEXT,

        FOREIGN KEY (scheme_id)
        REFERENCES schemes(scheme_id)
        ON DELETE CASCADE
    )
    """)

    # 5. APPLICATION STEPS
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS application_steps (
        step_id INTEGER PRIMARY KEY AUTOINCREMENT,
        scheme_id INTEGER NOT NULL,
        step_number INTEGER NOT NULL,
        instruction TEXT NOT NULL,
        official_url TEXT,

        FOREIGN KEY (scheme_id)
        REFERENCES schemes(scheme_id)
        ON DELETE CASCADE
    )
    """)

    # 6. OFFICIAL SOURCES AND VERIFICATION
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS scheme_sources (
        source_id INTEGER PRIMARY KEY AUTOINCREMENT,
        scheme_id INTEGER NOT NULL,
        source_name TEXT,
        source_url TEXT NOT NULL,
        source_type TEXT,
        verified_on TEXT,
        verification_notes TEXT,

        FOREIGN KEY (scheme_id)
        REFERENCES schemes(scheme_id)
        ON DELETE CASCADE
    )
    """)

    # SEARCH INDEXES
    cursor.execute("""
    CREATE INDEX IF NOT EXISTS idx_schemes_category
    ON schemes(category)
    """)

    cursor.execute("""
    CREATE INDEX IF NOT EXISTS idx_schemes_status
    ON schemes(scheme_status)
    """)

    cursor.execute("""
    CREATE INDEX IF NOT EXISTS idx_eligibility_type
    ON eligibility_rules(rule_type)
    """)

    conn.commit()
    conn.close()

    print("Government Scheme Database created successfully!")
    print("6 tables created successfully!")


if __name__ == "__main__":
    create_tables()
