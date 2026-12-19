"""
reset_password.py — VaultEye authorized password reset tool.

Security model:
  - Requires direct server access (only admins can reach this file)
  - Requires ADMIN_SECRET from .env to be entered correctly at runtime
  - Enforces a strong password policy before any change is made
  - Logs every reset attempt (success and failure) with a timestamp

Strong password rules:
  ✓ Minimum 12 characters
  ✓ At least 1 uppercase letter  (A-Z)
  ✓ At least 1 lowercase letter  (a-z)
  ✓ At least 1 digit             (0-9)
  ✓ At least 1 special character (!@#$%^&*...)

Usage (from backend/ directory):
    python reset_password.py
"""

import os
import sys
import re
import getpass
import logging
from datetime import datetime, timezone
from pathlib import Path
from dotenv import load_dotenv, find_dotenv

load_dotenv(find_dotenv())

# ── Logging setup ────────────────────────────────────────────
LOG_FILE = Path(__file__).parent / "password_reset.log"
logging.basicConfig(
    filename=LOG_FILE,
    level=logging.INFO,
    format="%(asctime)s UTC | %(levelname)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logging.Formatter.converter = lambda *args: datetime.now(timezone.utc).timetuple()


def audit(msg: str):
    """Write to both the log file and stdout."""
    logging.info(msg)
    print(f"  [AUDIT] {msg}")


SEPARATOR = "=" * 55
THIN      = "-" * 55

SPECIAL_CHARS = r"!@#$%^&*()_+\-=\[\]{};':\"\\|,.<>\/?`~"
PASSWORD_RULES = [
    (r".{12,}",                   "Minimum 12 characters"),
    (r"[A-Z]",                    "At least 1 uppercase letter (A-Z)"),
    (r"[a-z]",                    "At least 1 lowercase letter (a-z)"),
    (r"[0-9]",                    "At least 1 digit (0-9)"),
    (rf"[{SPECIAL_CHARS}]",       "At least 1 special character (!@#$%^&*...)"),
]


def validate_password(password: str) -> list[str]:
    """Return list of unmet rules. Empty list = password is strong."""
    return [msg for pattern, msg in PASSWORD_RULES if not re.search(pattern, password)]


print(SEPARATOR)
print("  VaultEye — Authorized Password Reset")
print(SEPARATOR)
print("""
  ACCESS RESTRICTED
  This tool is for authorized administrators only.
  All actions are logged with timestamps.
""")

# ── Step 1: Verify admin secret ──────────────────────────────
ADMIN_SECRET = os.getenv("ADMIN_SECRET", "")
if not ADMIN_SECRET:
    print("  ✗ ADMIN_SECRET is not set in .env — aborting.")
    audit("FAILED reset attempt — ADMIN_SECRET not configured in environment")
    sys.exit(1)

entered_secret = getpass.getpass("  Enter Admin Secret: ")

if entered_secret != ADMIN_SECRET:
    print("\n  ✗ Incorrect admin secret. Access denied.")
    audit("FAILED reset attempt — incorrect admin secret provided")
    sys.exit(1)

print("  ✓ Admin secret verified.\n")

# ── Step 2: Connect to database ──────────────────────────────
try:
    import psycopg2
    from psycopg2.extras import RealDictCursor
except ImportError:
    print("  ✗ psycopg2 not installed.")
    sys.exit(1)

try:
    conn = psycopg2.connect(os.getenv("DATABASE_URL"), cursor_factory=RealDictCursor)
    conn.autocommit = False
except Exception as e:
    print(f"  ✗ Database connection failed: {e}")
    audit(f"FAILED reset attempt — database connection error: {e}")
    sys.exit(1)

# ── Step 3: Identify target account ─────────────────────────
print(THIN)
print("  User Account Selection")
print(THIN)

# List existing users
cur = conn.cursor()
cur.execute("SELECT email, created_at FROM users ORDER BY created_at")
users = cur.fetchall()
cur.close()

if not users:
    print("  ✗ No user accounts found in the database.")
    conn.close()
    sys.exit(1)

print(f"\n  Registered accounts ({len(users)}):")
for i, u in enumerate(users, 1):
    print(f"    {i}. {u['email']}")

print()
target_email = input("  Enter the email address to reset: ").strip().lower()

# Verify email exists
cur = conn.cursor()
cur.execute("SELECT id, email FROM users WHERE email = %s", (target_email,))
user = cur.fetchone()
cur.close()

if not user:
    print(f"\n  ✗ No account found for: {target_email}")
    audit(f"FAILED reset — account not found: {target_email}")
    conn.close()
    sys.exit(1)

print(f"  ✓ Account found: {user['email']}\n")

# ── Step 4: New password ─────────────────────────────────────
print(THIN)
print("  Password Requirements")
print(THIN)
for _, rule in PASSWORD_RULES:
    print(f"    • {rule}")
print()

MAX_ATTEMPTS = 3
for attempt in range(1, MAX_ATTEMPTS + 1):
    new_password = getpass.getpass(f"  New password (attempt {attempt}/{MAX_ATTEMPTS}): ")
    confirm      = getpass.getpass("  Confirm new password: ")

    if new_password != confirm:
        print("  ✗ Passwords do not match.\n")
        continue

    failures = validate_password(new_password)
    if failures:
        print("  ✗ Password does not meet requirements:")
        for f in failures:
            print(f"      - {f}")
        print()
        continue

    # Password is strong and confirmed
    break
else:
    print(f"\n  ✗ Too many failed attempts. Aborting.")
    audit(f"FAILED reset for {target_email} — too many weak password attempts")
    conn.close()
    sys.exit(1)

# ── Step 5: Hash and save ────────────────────────────────────
try:
    from passlib.context import CryptContext
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    hashed = pwd_context.hash(new_password)
except Exception as e:
    print(f"  ✗ Failed to hash password: {e}")
    conn.close()
    sys.exit(1)

print()
confirm_action = input(f"  Confirm reset for '{target_email}'? (yes/no): ").strip().lower()
if confirm_action != "yes":
    print("  Reset cancelled.")
    audit(f"Reset cancelled by admin for: {target_email}")
    conn.close()
    sys.exit(0)

try:
    cur = conn.cursor()
    cur.execute(
        "UPDATE users SET hashed_password = %s WHERE email = %s",
        (hashed, target_email),
    )
    conn.commit()
    cur.close()
    conn.close()
except Exception as e:
    conn.rollback()
    conn.close()
    print(f"  ✗ Database update failed: {e}")
    audit(f"FAILED reset for {target_email} — DB update error: {e}")
    sys.exit(1)

# ── Done ─────────────────────────────────────────────────────
print(f"\n{SEPARATOR}")
print(f"  ✓ Password successfully reset for: {target_email}")
print(f"  ✓ Reset logged to: {LOG_FILE.name}")
print(SEPARATOR)

audit(f"SUCCESS — password reset for: {target_email}")
