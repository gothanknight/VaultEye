"""
verify_database.py — VaultEye database verification script.

Connects to the vaulteye_local PostgreSQL database and checks:
  - Connection health
  - Table existence and row counts
  - Fraud vs legitimate transaction distribution
  - Sample transaction data

Usage (from backend/ directory):
    python verify_database.py
"""

import os
import sys
from dotenv import load_dotenv, find_dotenv

load_dotenv(find_dotenv())

try:
    import psycopg2
    from psycopg2.extras import RealDictCursor
except ImportError:
    print("✗ psycopg2 not installed. Run: pip install psycopg2-binary")
    sys.exit(1)

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:postgres@localhost:5432/vaulteye_logs",
)

SEPARATOR = "-" * 55


def ok(msg):  print(f"  ✓ {msg}")
def fail(msg): print(f"  ✗ {msg}")
def info(msg): print(f"    {msg}")


# ── 1. Connect ──────────────────────────────────────────────
print(SEPARATOR)
print("  VaultEye — Database Verification")
print(SEPARATOR)

try:
    conn = psycopg2.connect(DATABASE_URL, cursor_factory=RealDictCursor)
    conn.autocommit = True

    # Pull the actual database name from the connection
    cur = conn.cursor()
    cur.execute("SELECT current_database()")
    db_name = cur.fetchone()["current_database"]
    cur.close()

    ok(f"Connected to '{db_name}' successfully")
except psycopg2.OperationalError as e:
    fail(f"Could not connect to database")
    info(f"URL: {DATABASE_URL}")
    info(f"Error: {e}")
    info("")
    info("Make sure PostgreSQL is running and the database exists:")
    info("  createdb vaulteye_local")
    info("  psql -U postgres -d vaulteye_local -f schema.sql")
    sys.exit(1)

print()


# ── 2. Check tables ─────────────────────────────────────────
print("  Checking tables...")
print()

EXPECTED_TABLES = ["transactions", "users"]

cur = conn.cursor()
cur.execute("""
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
    ORDER BY table_name
""")
existing = {row["table_name"] for row in cur.fetchall()}
cur.close()

for table in EXPECTED_TABLES:
    if table not in existing:
        fail(f"Table '{table}' does NOT exist")
        info("Run: psql -U postgres -d vaulteye_local -f schema.sql")
    else:
        cur = conn.cursor()
        cur.execute(f"SELECT COUNT(*) AS cnt FROM {table}")
        count = cur.fetchone()["cnt"]
        cur.close()
        ok(f"Table '{table}' exists ({count} rows)")

        if table == "transactions" and count > 0:
            # Fraud distribution — fraud_probability >= 0.5 = fraudulent
            cur = conn.cursor()
            cur.execute("""
                SELECT
                    SUM(CASE WHEN fraud_probability >= 0.5 THEN 1 ELSE 0 END) AS fraudulent,
                    SUM(CASE WHEN fraud_probability <  0.5 THEN 1 ELSE 0 END) AS legitimate
                FROM transactions
            """)
            dist = cur.fetchone()
            cur.close()
            info(f"Legitimate transactions : {dist['legitimate']}")
            info(f"Fraudulent transactions : {dist['fraudulent']}")

            # Risk level breakdown
            cur = conn.cursor()
            cur.execute("""
                SELECT risk_level, COUNT(*) AS cnt
                FROM transactions
                GROUP BY risk_level
                ORDER BY cnt DESC
            """)
            risk_rows = cur.fetchall()
            cur.close()
            info("Risk level breakdown:")
            for r in risk_rows:
                info(f"  {r['risk_level']:<10} {r['cnt']}")

print()


# ── 3. Sample transaction data ───────────────────────────────
print("  Sample transaction data (last 5 rows):")
print()

cur = conn.cursor()
cur.execute("""
    SELECT id, type, amount, fraud_probability, risk_level, created_at
    FROM transactions
    ORDER BY created_at DESC
    LIMIT 5
""")
samples = cur.fetchall()
cur.close()

if not samples:
    info("No transactions found. Use the app to score some transactions first.")
else:
    # Header
    print(f"  {'#':<4} {'TYPE':<12} {'AMOUNT':>12} {'PROB':>6}  {'RISK':<10} {'CREATED AT'}")
    print(f"  {'-'*4} {'-'*12} {'-'*12} {'-'*6}  {'-'*10} {'-'*20}")
    for i, row in enumerate(samples, 1):
        created = row["created_at"].strftime("%Y-%m-%d %H:%M") if row["created_at"] else "—"
        print(
            f"  {i:<4} {row['type']:<12} {row['amount']:>12,.2f} "
            f"{row['fraud_probability']:>6.4f}  {row['risk_level']:<10} {created}"
        )

print()
conn.close()
print(SEPARATOR)
print("  Verification complete.")
print(SEPARATOR)
