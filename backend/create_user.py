"""
One-time script — run this once to create the demo fraud analyst account.
After running, it won't create duplicates (ON CONFLICT DO NOTHING).

Run from backend/ directory:
    python create_user.py
"""
from dotenv import load_dotenv, find_dotenv
load_dotenv(find_dotenv())

from passlib.context import CryptContext
from db import get_conn

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

EMAIL    = "fraud.analyst@vaulteye.com"
PASSWORD = "VaultEye@2024"

hashed = pwd_context.hash(PASSWORD)

try:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO users (email, hashed_password)
        VALUES (%s, %s)
        ON CONFLICT (email) DO NOTHING
        RETURNING id
        """,
        (EMAIL, hashed),
    )
    row = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()

    if row:
        print(f"[OK] User created: {EMAIL}")
        print(f"  User ID: {row['id']}")
    else:
        print(f"[SKIP] User already exists: {EMAIL}")
except Exception as e:
    print(f"Error: {e}")
