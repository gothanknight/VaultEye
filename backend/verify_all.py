"""
verify_all.py — VaultEye full system verification.

Runs database, API, and model checks in one command and prints a
combined pass/fail report.

Usage (from backend/ directory, with uvicorn already running):
    python verify_all.py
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

try:
    import requests
except ImportError:
    print("✗ requests not installed. Run: pip install requests")
    sys.exit(1)

DATABASE_URL = os.getenv("DATABASE_URL", "")
BASE_URL     = "http://localhost:8000"
CREDENTIALS  = {"email": "fraud.analyst@vaulteye.com", "password": "VaultEye@2024"}
SAMPLE_TX    = {"amount": 250000.0, "type": "TRANSFER", "old_balance": 250000.0, "new_balance": 0.0}

SEPARATOR = "=" * 55
THIN      = "-" * 55

# Track overall results
results = {"database": None, "api": None, "model": None}


def ok(msg):   print(f"  ✓ {msg}")
def fail(msg): print(f"  ✗ {msg}")
def warn(msg): print(f"  ⚠ {msg}")
def info(msg): print(f"    {msg}")


print(SEPARATOR)
print("  === VAULTEYE SYSTEM VERIFICATION ===")
print(SEPARATOR)


# ── [1/3] DATABASE ───────────────────────────────────────────
print("\n  [1/3] DATABASE VERIFICATION")
print(THIN)

db_ok        = True
tables_found = 0
tx_count     = 0
user_count   = 0

try:
    conn = psycopg2.connect(DATABASE_URL, cursor_factory=RealDictCursor)
    conn.autocommit = True

    cur = conn.cursor()
    cur.execute("SELECT current_database()")
    db_name = cur.fetchone()["current_database"]
    cur.close()
    ok(f"Connected to '{db_name}'")

    # Check tables
    cur = conn.cursor()
    cur.execute("""
        SELECT table_name FROM information_schema.tables
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    """)
    existing = {r["table_name"] for r in cur.fetchall()}
    cur.close()

    for tbl in ["transactions", "users"]:
        if tbl in existing:
            tables_found += 1

    ok(f"Tables created: {tables_found}/2")

    # Row counts
    if "transactions" in existing:
        cur = conn.cursor()
        cur.execute("SELECT COUNT(*) AS cnt FROM transactions")
        tx_count = cur.fetchone()["cnt"]
        cur.close()
        ok(f"Sample data loaded: {tx_count} transaction(s)")
    else:
        fail("Table 'transactions' missing")
        db_ok = False

    if "users" in existing:
        cur = conn.cursor()
        cur.execute("SELECT COUNT(*) AS cnt FROM users")
        user_count = cur.fetchone()["cnt"]
        cur.close()
        ok(f"Users table: {user_count} user(s)")
    else:
        fail("Table 'users' missing")
        db_ok = False

    conn.close()

except psycopg2.OperationalError as e:
    fail(f"Cannot connect to database: {e}")
    db_ok = False

results["database"] = db_ok
print(f"\n  Status: {'OK' if db_ok else 'FAILED'}")


# ── [2/3] API ────────────────────────────────────────────────
print(f"\n{THIN}")
print("  [2/3] API VERIFICATION")
print(THIN)

api_ok    = True
token     = None
model_type   = "Unknown"
feature_count = 0

# Health check
try:
    r = requests.get(f"{BASE_URL}/health", timeout=5)
    if r.status_code == 200:
        ok(f"FastAPI running on {BASE_URL}")
        ok("Health check: OK")
    else:
        fail(f"Health check returned {r.status_code}")
        api_ok = False
except requests.ConnectionError:
    fail(f"Cannot reach FastAPI at {BASE_URL}")
    fail("Make sure uvicorn is running: uvicorn main:app --reload")
    api_ok = False

# Login
if api_ok:
    try:
        r = requests.post(f"{BASE_URL}/login", json=CREDENTIALS, timeout=5)
        if r.status_code == 200:
            token = r.json().get("access_token")
            ok("Authentication: JWT received")
        else:
            fail(f"Login failed ({r.status_code}) — run: python create_user.py")
            api_ok = False
    except requests.ConnectionError:
        fail("Login endpoint unreachable")
        api_ok = False

# Model info
if api_ok:
    try:
        r = requests.get(f"{BASE_URL}/model-info", timeout=5)
        if r.status_code == 200:
            data = r.json()
            model_type    = data.get("model_type", "Unknown")
            feature_count = data.get("feature_count", 0)
            ok(f"Model loaded: {model_type} ({feature_count} features)")
            results["model"] = True
        else:
            fail(f"Model-info endpoint returned {r.status_code}")
            results["model"] = False
    except requests.ConnectionError:
        fail("Model-info endpoint unreachable")
        results["model"] = False

# Prediction
if api_ok and token:
    headers = {"Authorization": f"Bearer {token}"}
    try:
        r = requests.post(f"{BASE_URL}/score-transaction", json=SAMPLE_TX, headers=headers, timeout=10)
        if r.status_code == 200:
            data  = r.json()
            prob  = data.get("fraud_probability", 0)
            risk  = data.get("risk_level", "?")
            label = "FRAUD" if prob >= 0.5 else "LEGITIMATE"
            ok(f"Prediction endpoint: Working")
            info(f"Sample result → {label} ({risk}, confidence {prob:.4f})")
        else:
            fail(f"Prediction endpoint returned {r.status_code}")
            api_ok = False
    except requests.ConnectionError:
        fail("Score endpoint unreachable")
        api_ok = False

# Transactions list
if api_ok and token:
    try:
        r = requests.get(f"{BASE_URL}/transactions", headers=headers, timeout=5)
        if r.status_code == 200:
            count = len(r.json())
            ok(f"Transactions endpoint: {count} record(s) returned")
        else:
            fail(f"Transactions endpoint returned {r.status_code}")
            api_ok = False
    except requests.ConnectionError:
        fail("Transactions endpoint unreachable")
        api_ok = False

results["api"] = api_ok
if results.get("model") is None:
    results["model"] = api_ok

print(f"\n  Status: {'OK' if api_ok else 'FAILED'}")


# ── [3/3] FRONTEND ───────────────────────────────────────────
print(f"\n{THIN}")
print("  [3/3] FRONTEND VERIFICATION")
print(THIN)
warn("Cannot auto-test browser (manual check required)")
info("See: verify_frontend.py for step-by-step instructions")
info("Quick check: open http://localhost:5173 in your browser")
print("\n  Manual Status: [User will verify]")


# ── FINAL REPORT ─────────────────────────────────────────────
print(f"\n{SEPARATOR}")
print("  === FINAL RESULT ===")
print(SEPARATOR)

db_label    = "✓ OK"              if results["database"] else "✗ FAILED"
api_label   = "✓ OK"              if results["api"]      else "✗ FAILED"
model_label = "✓ OK"              if results["model"]    else "✗ FAILED"
fe_label    = "⚠ Manual check required"

print(f"\n  Database  : {db_label}")
print(f"  API       : {api_label}")
print(f"  Frontend  : {fe_label}")
print(f"  Model     : {model_label}")

all_ok = results["database"] and results["api"] and results["model"]

print()
if all_ok:
    print("  ✓ ALL SYSTEMS OK")
else:
    print("  ✗ ISSUES FOUND — review the failures above")

print(SEPARATOR)
