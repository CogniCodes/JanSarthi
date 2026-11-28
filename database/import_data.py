
import sqlite3
import json
from pathlib import Path
from datetime import date


# -----------------------------------------
# PATH CONFIGURATION
# -----------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent

DB_PATH = BASE_DIR / "database" / "schemes_master.db"
JSON_PATH = BASE_DIR / "data" / "schemes.json"


# -----------------------------------------
# MAIN IMPORT FUNCTION
# -----------------------------------------

def import_schemes():

    # Check whether JSON file exists
    if not JSON_PATH.exists():
        raise FileNotFoundError(
            f"Schemes JSON file not found: {JSON_PATH}"
        )

    # Read JSON data
    with open(JSON_PATH, "r", encoding="utf-8") as file:
        schemes = json.load(file)

    if not isinstance(schemes, list):
        raise ValueError("JSON must contain a list of schemes.")

    # Check duplicate scheme codes
    scheme_codes = [
        scheme["scheme_code"] for scheme in schemes
    ]

    if len(scheme_codes) != len(set(scheme_codes)):
        raise ValueError("Duplicate scheme_code found in JSON.")

    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA foreign_keys = ON")

    cursor = conn.cursor()

    today = date.today().isoformat()

    try:

        for scheme in schemes:

            print(
                f"Importing: {scheme['scheme_name']}"
            )

            # -----------------------------------------
            # 1. INSERT / UPDATE MAIN SCHEME
            # -----------------------------------------

            cursor.execute("""
                INSERT INTO schemes (
                    scheme_code,
                    scheme_name,
                    description,
                    category,
                    subcategory,
                    government_level,
                    applicable_states,
                    ministry,
                    target_beneficiaries,
                    scheme_status,
                    application_url,
                    updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

                ON CONFLICT(scheme_code) DO UPDATE SET

                    scheme_name = excluded.scheme_name,
                    description = excluded.description,
                    category = excluded.category,
                    subcategory = excluded.subcategory,
                    government_level = excluded.government_level,
                    applicable_states = excluded.applicable_states,
                    ministry = excluded.ministry,
                    target_beneficiaries = excluded.target_beneficiaries,
                    scheme_status = excluded.scheme_status,
                    application_url = excluded.application_url,
                    updated_at = excluded.updated_at

            """, (
                scheme["scheme_code"],
                scheme["scheme_name"],
                scheme["description"],
                scheme["category"],
                scheme["subcategory"],
                scheme["government_level"],
                json.dumps(scheme["applicable_states"]),
                scheme["ministry"],
                json.dumps(scheme["target_beneficiaries"]),
                scheme["scheme_status"],
                scheme["application_url"],
                today
            ))

            # Get scheme_id
            cursor.execute("""
                SELECT scheme_id
                FROM schemes
                WHERE scheme_code = ?
            """, (scheme["scheme_code"],))

            result = cursor.fetchone()

            if result is None:
                raise Exception(
                    f"Could not retrieve ID for {scheme['scheme_code']}"
                )

            scheme_id = result[0]

            # -----------------------------------------
            # 2. DELETE OLD RELATED RECORDS
            # -----------------------------------------

            related_tables = [
                "eligibility_rules",
                "scheme_benefits",
                "scheme_documents",
                "application_steps",
                "scheme_sources"
            ]

            for table in related_tables:

                cursor.execute(
                    f"DELETE FROM {table} WHERE scheme_id = ?",
                    (scheme_id,)
                )

            # -----------------------------------------
            # 3. ELIGIBILITY RULES
            # -----------------------------------------

            for rule in scheme.get("rules", []):

                cursor.execute("""
                    INSERT INTO eligibility_rules (
                        scheme_id,
                        rule_type,
                        operator,
                        rule_value,
                        description
                    )
                    VALUES (?, ?, ?, ?, ?)
                """, (
                    scheme_id,
                    rule["type"],
                    rule["operator"],
                    str(rule["value"]),
                    rule["description"]
                ))

            # -----------------------------------------
            # 4. SCHEME BENEFITS
            # -----------------------------------------

            for benefit in scheme.get("benefits", []):

                cursor.execute("""
                    INSERT INTO scheme_benefits (
                        scheme_id,
                        benefit_type,
                        benefit_description,
                        benefit_amount,
                        benefit_frequency
                    )
                    VALUES (?, ?, ?, ?, ?)
                """, (
                    scheme_id,
                    benefit["type"],
                    benefit["description"],
                    benefit["amount"],
                    benefit["frequency"]
                ))

            # -----------------------------------------
            # 5. REQUIRED DOCUMENTS
            # -----------------------------------------

            for document in scheme.get("documents", []):

                cursor.execute("""
                    INSERT INTO scheme_documents (
                        scheme_id,
                        document_name,
                        is_mandatory
                    )
                    VALUES (?, ?, ?)
                """, (
                    scheme_id,
                    document["name"],
                    document["mandatory"]
                ))

            # -----------------------------------------
            # 6. APPLICATION STEPS
            # -----------------------------------------

            for number, step in enumerate(
                scheme.get("steps", []),
                start=1
            ):

                cursor.execute("""
                    INSERT INTO application_steps (
                        scheme_id,
                        step_number,
                        instruction
                    )
                    VALUES (?, ?, ?)
                """, (
                    scheme_id,
                    number,
                    step["instruction"]
                ))

            # -----------------------------------------
            # 7. SCHEME SOURCES
            # -----------------------------------------

            for source in scheme.get("sources", []):

                cursor.execute("""
                    INSERT INTO scheme_sources (
                        scheme_id,
                        source_name,
                        source_url,
                        source_type,
                        verification_status,
                        verified_on,
                        last_checked_on,
                        verification_notes
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    scheme_id,
                    source["name"],
                    source["url"],
                    source["type"],

                    # Source is not verified yet
                    "unverified",

                    # These remain NULL until actual verification
                    None,
                    None,

                    # Honest verification note
                    "Official source identified. "
                    "Detailed verification of current scheme "
                    "information is pending."
                ))

        # -----------------------------------------
        # 8. COMMIT TRANSACTION
        # -----------------------------------------

        conn.commit()

        print("\n================================")
        print("SCHEME IMPORT SUCCESSFUL!")
        print(f"Total schemes imported: {len(schemes)}")
        print("================================")

    except Exception as error:

        # Undo all changes if anything fails
        conn.rollback()

        print("\nIMPORT FAILED!")
        print("Error:", error)

        raise

    finally:

        conn.close()


# -----------------------------------------
# PROGRAM ENTRY POINT
# -----------------------------------------

if __name__ == "__main__":
    import_schemes()
