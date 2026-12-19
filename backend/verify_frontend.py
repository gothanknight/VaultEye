"""
verify_frontend.py — VaultEye manual frontend verification guide.

Prints step-by-step instructions for testing the React UI in a browser.

Usage (from backend/ directory):
    python verify_frontend.py
"""

SEPARATOR = "=" * 55
THIN      = "-" * 55

print(SEPARATOR)
print("  VaultEye — Frontend Verification Guide")
print(SEPARATOR)

print("""
  This is a browser-based (manual) test.
  Make sure the following are already running:

    Terminal 1:  uvicorn main:app --reload     (backend)
    Terminal 2:  npm run dev                   (frontend)
""")

print(THIN)
print("  STEP-BY-STEP VERIFICATION")
print(THIN)

steps = [
    (
        "Open the app in your browser",
        [
            "Go to:  http://localhost:5173",
            "You should see the VaultEye login page.",
        ],
    ),
    (
        "Check that the UI loads without errors",
        [
            "Open DevTools with F12.",
            "Click the 'Console' tab.",
            "There should be NO red error messages on load.",
        ],
    ),
    (
        "Log in with the demo account",
        [
            "Email:    fraud.analyst@vaulteye.com",
            "Password: VaultEye@2024",
            "Click 'Sign In' — you should land on the Dashboard.",
        ],
    ),
    (
        "Navigate to the transaction scoring form",
        [
            "Use the sidebar to open the Score / Dashboard page.",
            "You should see input fields for Amount, Type,",
            "Old Balance, and New Balance.",
        ],
    ),
    (
        "Submit a LEGITIMATE transaction",
        [
            "Amount      : 500",
            "Type        : PAYMENT",
            "Old Balance : 10000",
            "New Balance : 9500",
            "Click 'Score Transaction'.",
            "Expected: LOW or REVIEW risk, low confidence score.",
        ],
    ),
    (
        "Submit a FRAUD transaction",
        [
            "Amount      : 250000",
            "Type        : TRANSFER",
            "Old Balance : 250000",
            "New Balance : 0",
            "Click 'Score Transaction'.",
            "Expected: HIGH or CRITICAL risk, high confidence score.",
        ],
    ),
    (
        "Verify the prediction result",
        [
            "A score bar and risk badge should appear within 1-2 seconds.",
            "The result should show fraud_probability and risk_level.",
            "The transaction should appear in the history table.",
        ],
    ),
    (
        "Test 3-5 more predictions for consistency",
        [
            "Mix different types: CASH_OUT, DEBIT, CASH_IN.",
            "Results should vary — not all the same prediction.",
            "Each new score should appear in the history list.",
        ],
    ),
    (
        "Check the Charts page",
        [
            "Click 'Charts' in the sidebar.",
            "The donut chart and bar chart should render with data.",
            "No blank/broken chart areas.",
        ],
    ),
]

for i, (title, details) in enumerate(steps, 1):
    print(f"\n  Step {i}: {title}")
    for d in details:
        print(f"    • {d}")

print(f"\n{THIN}")
print("  SIGNS OF A WORKING SYSTEM")
print(THIN)
working = [
    "UI loads without errors",
    "Login succeeds and redirects to dashboard",
    "Form submits data and gets a response within 1-2 seconds",
    "Fraud predictions vary based on input",
    "Transaction history updates after each score",
    "No red errors in DevTools Console",
    "Charts render with data",
]
for w in working:
    print(f"  ✓  {w}")

print(f"\n{THIN}")
print("  SIGNS OF PROBLEMS")
print(THIN)
problems = [
    "Network errors or CORS errors in DevTools Console",
    '"Connection refused" or 502/503 responses',
    "Predictions take more than 5 seconds",
    "Every input returns the same prediction",
    "History table never updates",
    "Charts are blank after logging in",
]
for p in problems:
    print(f"  ✗  {p}")

print(f"\n{SEPARATOR}")
print("  If you see problems, check:")
print("    • uvicorn is running on port 8000")
print("    • Vite dev server is running on port 5173")
print("    • vite.config.js proxies /api → http://127.0.0.1:8000")
print("    • DATABASE_URL in .env is correct")
print(SEPARATOR)
