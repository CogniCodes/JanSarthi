import sqlite3

conn = sqlite3.connect("database/schemes_master.db")

for name, sql in conn.execute(
    "SELECT name, sql FROM sqlite_master WHERE type='table'"
):
    print(sql)
    print()

conn.close()