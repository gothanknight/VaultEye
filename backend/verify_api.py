"""
verify_api.py — VaultEye FastAPI endpoint verification script.

Tests all key API endpoints against the running backend:
  - GET  /health              (public)
  - POST /login               (get JWT)
  - POST /score-transaction   (fraud prediction)
  - GET  /transactions        (history list)
  - GET  /model-info          (model metadata)

Usage (from backend/ directory, with uvicorn already running):
    python verify_api.py
"""

import sys
import json

try:
    import requests
except ImportError:
    print("✗ requests not installed. Run: pip install requests")
    sys.exit(1)

BASE_URL = "http://localhost:8000"
SEPARATOR = "-" * 55

CREDENTIALS = {
    "email":    "fraud.analyst@vaulteye.com",
    "password": "VaultEye@2024",
}

# Realistic sample transaction — high-risk TRANSFER that drains the account
SAMPLE_TRANSACTION = {
    "amount":      250000.00,
    "type":        "TRANSFER",
    "old_balance": 250000.00,
    "new_balance": 0.00,
}


def ok(msg):   print(f"  ✓ {msg}")
def fail(msg): print(f"  ✗ {msg}")
def info(msg): print(f"    {msg}")


print(SEPARATOR)
print("  VaultEye — API Endpoint Verification")
print(SEPARATOR)
print()

# ── 1. Health check ─────────────────────────────────────────
print("  [1/5] Health Check")
try:
    r = requests.get(f"{BASE_URL}/health", timeout=5)
    if r.status_code == 200:
        ok(f"FastAPI Health Check: OK ({r.status_code})")
    else:
        fail(f"Health check returned {r.status_code}: {r.text}")
except requests.ConnectionError:
    fail("Could not reach the API at http://localhost:8000")
    info("Make sure uvicorn is running:  uvicorn main:app --reload")
    sys.exit(1)

print()

# ── 2. Login — obtain JWT ────────────────────────────────────
print("  [2/5] Authentication (POST /login)")
try:
    r = requests.post(f"{BASE_URL}/login", json=CREDENTIALS, timeout=5)
    if r.status_code == 200:
        token = r.json().get("access_token")
        ok(f"Login successful — JWT received")
        info(f"Token prefix: {token[:40]}...")
    else:
        fail(f"Login failed ({r.status_code}): {r.text}")
        info("Make sure the demo user exists: python create_user.py")
        sys.exit(1)
except requests.ConnectionError:
    fail("Could not reach /login")
    sys.exit(1)

HEADERS = {"Authorization": f"Bearer {token}"}
print()

# ── 3. Fraud prediction ──────────────────────────────────────
print("  [3/5] Model Prediction (POST /score-transaction)")
info(f"Input transaction:")
info(f"  type        : {SAMPLE_TRANSACTION['type']}")
info(f"  amount      : {SAMPLE_TRANSACTION['amount']:,.2f}")
info(f"  old_balance : {SAMPLE_TRANSACTION['old_balance']:,.2f}")
info(f"  new_balance : {SAMPLE_TRANSACTION['new_balance']:,.2f}")
print()

try:
    r = requests.post(
        f"{BASE_URL}/score-transaction",
        json=SAMPLE_TRANSACTION,
        headers=HEADERS,
        timeout=10,
    )
    if r.status_code == 200:
        data = r.json()
        prob       = data.get("fraud_probability", 0)
        risk       = data.get("risk_level", "UNKNOWN")
        tx_id      = data.get("transaction_id", "—")
        label      = "FRAUD" if prob >= 0.5 else "LEGITIMATE"
        ok(f"Model Prediction Test:")
        info(f"  Prediction  : {label} ({risk})")
        info(f"  Confidence  : {prob:.4f}  ({prob*100:.1f}%)")
        info(f"  Saved as ID : {tx_id}")
        ok(f"Response received successfully")
    else:
        fail(f"Score endpoint returned {r.status_code}: {r.text}")
except requests.ConnectionError:
    fail("Could not reach /score-transaction")

print()

# ── 4. Transactions list ─────────────────────────────────────
print("  [4/5] Transaction History (GET /transactions)")
try:
    r = requests.get(f"{BASE_URL}/transactions", headers=HEADERS, timeout=5)
    if r.status_code == 200:
        rows = r.json()
        count = len(rows)
        ok(f"Transactions List: {count} transaction(s) returned")
        if rows:
            latest = rows[0]
            info(f"  Latest: {latest.get('type')} | "
                 f"amount={latest.get('amount'):,.2f} | "
                 f"risk={latest.get('risk_level')}")
    else:
        fail(f"Transactions endpoint returned {r.status_code}: {r.text}")
except requests.ConnectionError:
    fail("Could not reach /transactions")

print()

# ── 5. Model info ────────────────────────────────────────────
print("  [5/5] Model Metadata (GET /model-info)")
try:
    r = requests.get(f"{BASE_URL}/model-info", timeout=5)
    if r.status_code == 200:
        data = r.json()
        model_type     = data.get("model_type", "Unknown")
        feature_count  = data.get("feature_count", 0)
        features       = data.get("features", [])
        ok(f"Model Info: {model_type} loaded, features: {feature_count}")
        info("Feature list:")
        for f in features:
            info(f"  • {f}")
    else:
        fail(f"Model-info endpoint returned {r.status_code}: {r.text}")
except requests.ConnectionError:
    fail("Could not reach /model-info")

print()
print(SEPARATOR)
print("  Verification complete.")
print(SEPARATOR)
