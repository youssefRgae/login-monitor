"""Create the tables and the starting accounts in the login_monitor database.

Run from the project root after create_database.ps1:

    backend\\.venv\\Scripts\\python.exe backend\\scripts\\init_db.py

Safe to run again: the schema only adds what is missing and accounts are upserted.
The admin password is asked for at the prompt (or read from ADMIN_PASSWORD) and
stored only as an argon2id hash. It is never written to a file.
"""

import getpass
import os
from datetime import date
from pathlib import Path

import psycopg
from argon2 import PasswordHasher
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
SCHEMA = ROOT / "backend" / "db" / "schema.sql"

CURRENT_TERM = "Fall 2026"
PREVIOUS_TERM = "Spring 2026"

# Synthetic demo students. Their passwords are simple on purpose: this is a class demo.
STUDENTS = [
    {
        "username": "student01", "password": "123456", "full_name": "Mariam Adel",
        "student_number": "240110100", "track": "Cybersecurity", "level": 3,
        "advisor": "Dr. Rania Lotfy", "gpa": "3.42", "credits": 92,
        "previous": {"CET221": "A-", "CET231": "B+", "MTH211": "A", "CET241": "B+"},
        "progress": {"CET322": 64, "CET314": 71, "CET331": 58, "CET341": 49, "MTH221": 66, "HUM201": 80},
        "paid": 52000,
    },
    {
        "username": "student02", "password": "123456", "full_name": "Omar Khaled",
        "student_number": "240110137", "track": "Cloud and Networks", "level": 3,
        "advisor": "Dr. Hesham Fouad", "gpa": "3.08", "credits": 88,
        "previous": {"CET221": "B", "CET231": "B+", "MTH211": "B-", "CET251": "A-"},
        "progress": {"CET322": 72, "CET314": 55, "CET331": 61, "CET341": 58, "MTH221": 47, "HUM201": 69},
        "paid": 26000,
    },
]

COURSES = [
    ("CET322", "Introduction to Cloud Computing", 3, "Dr. Hesham Fouad", "Sunday", "09:00–11:00", "Lab C204"),
    ("CET314", "Network Security", 3, "Dr. Rania Lotfy", "Monday", "11:00–13:00", "Hall B102"),
    ("CET331", "Database Systems", 3, "Dr. Ahmed Zaki", "Tuesday", "09:00–11:00", "Lab C110"),
    ("CET341", "Operating Systems", 3, "Dr. Mona Saber", "Wednesday", "13:00–15:00", "Hall A201"),
    ("MTH221", "Probability and Statistics", 3, "Dr. Sherif Anwar", "Thursday", "09:00–11:00", "Hall A105"),
    ("HUM201", "Technical Writing", 2, "Ms. Aya Fahmy", "Thursday", "12:00–14:00", "Room D012"),
    ("CET221", "Computer Networks", 3, "Dr. Rania Lotfy", None, None, None),
    ("CET231", "Data Structures", 3, "Dr. Ahmed Zaki", None, None, None),
    ("CET241", "Digital Logic", 3, "Dr. Mona Saber", None, None, None),
    ("CET251", "Web Development", 3, "Dr. Hesham Fouad", None, None, None),
    ("MTH211", "Linear Algebra", 3, "Dr. Sherif Anwar", None, None, None),
]

UPSERT_ACCOUNT = """
    INSERT INTO accounts (username, email, full_name, role, password_hash)
    VALUES (%s, %s, %s, %s, %s)
    ON CONFLICT (lower(username)) DO UPDATE
       SET email = EXCLUDED.email, full_name = EXCLUDED.full_name, role = EXCLUDED.role,
           password_hash = EXCLUDED.password_hash, is_active = true, updated_at = now()
    RETURNING id
"""


def connect():
    load_dotenv(ROOT / ".env")
    return psycopg.connect(
        host=os.environ["DB_HOST"], port=os.environ["DB_PORT"], dbname=os.environ["DB_NAME"],
        user=os.environ["DB_USER"], password=os.environ["DB_PASSWORD"],
    )


def admin_credentials():
    username = os.environ.get("ADMIN_USERNAME") or input("Admin username (email): ").strip()
    password = os.environ.get("ADMIN_PASSWORD") or getpass.getpass("Admin password: ")
    if not username or len(password) < 8:
        raise SystemExit("The admin needs a username and a password of at least 8 characters.")
    return username, password


def main():
    hasher = PasswordHasher()
    admin_username, admin_password = admin_credentials()

    with connect() as conn, conn.cursor() as cur:
        cur.execute(SCHEMA.read_text(encoding="utf-8"))

        cur.executemany(
            """INSERT INTO courses (code, title, credits, instructor, meeting_day, meeting_time, room)
               VALUES (%s, %s, %s, %s, %s, %s, %s)
               ON CONFLICT (code) DO UPDATE SET title = EXCLUDED.title, credits = EXCLUDED.credits,
                 instructor = EXCLUDED.instructor, meeting_day = EXCLUDED.meeting_day,
                 meeting_time = EXCLUDED.meeting_time, room = EXCLUDED.room""",
            COURSES,
        )

        cur.execute(UPSERT_ACCOUNT, (admin_username, admin_username if "@" in admin_username else None,
                                     "Administrator", "admin", hasher.hash(admin_password)))

        for s in STUDENTS:
            cur.execute(UPSERT_ACCOUNT, (s["username"], f'{s["username"]}@students.sutech.example',
                                         s["full_name"], "student", hasher.hash(s["password"])))
            account_id = cur.fetchone()[0]
            cur.execute(
                """INSERT INTO students (account_id, student_number, program, track, level, advisor,
                                         credits_completed, cumulative_gpa)
                   VALUES (%s, %s, 'Information Technology', %s, %s, %s, %s, %s)
                   ON CONFLICT (account_id) DO UPDATE SET student_number = EXCLUDED.student_number,
                     track = EXCLUDED.track, level = EXCLUDED.level, advisor = EXCLUDED.advisor,
                     credits_completed = EXCLUDED.credits_completed, cumulative_gpa = EXCLUDED.cumulative_gpa""",
                (account_id, s["student_number"], s["track"], s["level"], s["advisor"], s["credits"], s["gpa"]),
            )
            cur.execute("DELETE FROM enrollments WHERE account_id = %s", (account_id,))
            cur.executemany(
                "INSERT INTO enrollments (account_id, course_code, term, progress) VALUES (%s, %s, %s, %s)",
                [(account_id, code, CURRENT_TERM, pct) for code, pct in s["progress"].items()],
            )
            cur.executemany(
                "INSERT INTO enrollments (account_id, course_code, term, grade, progress) VALUES (%s, %s, %s, %s, 100)",
                [(account_id, code, PREVIOUS_TERM, grade) for code, grade in s["previous"].items()],
            )
            cur.execute(
                """INSERT INTO tuition (account_id, term, total, paid, due_date) VALUES (%s, %s, 52000, %s, %s)
                   ON CONFLICT (account_id, term) DO UPDATE SET paid = EXCLUDED.paid, due_date = EXCLUDED.due_date""",
                (account_id, CURRENT_TERM, s["paid"], date(2026, 12, 31)),
            )

        cur.execute("SELECT role, count(*) FROM accounts GROUP BY role ORDER BY role")
        print("Accounts:", ", ".join(f"{n} {role}" for role, n in cur.fetchall()))
    print("Database is ready.")


if __name__ == "__main__":
    main()
