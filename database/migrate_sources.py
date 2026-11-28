
import sqlite3
from pathlib import Path

DB_PATH = (
    Path(__file__).resolve().parent / "schemes_master.db"
)

conn = sqlite3.connect(DB_PATH)
cursor = conn.cursor()

# Check existing columns
columns = {
    row[1]
    for row in cursor.execute(
        "PRAGMA table_info(scheme_sources)"
    ).fetchall()
}

# Add verification status
if "verification_status" not in columns:
    cursor.execute("""
        ALTER TABLE scheme_sources
        ADD COLUMN verification_status TEXT
        DEFAULT 'unverified'
    """)

# Add actual source review date
if "last_checked_on" not in columns:
    cursor.execute("""
        ALTER TABLE scheme_sources
        ADD COLUMN last_checked_on TEXT
    """)

# Previous automatically generated dates are not
# proof of verification.
cursor.execute("""
    UPDATE scheme_sources
    SET verified_on = NULL,
        verification_status = 'unverified',
        last_checked_on = NULL
    WHERE verification_status IS NULL
       OR verification_status = 'unverified'
""")

conn.commit()

print("Source verification system updated!")

print("\nCurrent source records:")
for row in cursor.execute("""
    SELECT source_name, verification_status, verified_on
    FROM scheme_sources
"""):
    print(row)

conn.close()
