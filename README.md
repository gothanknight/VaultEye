# VaultEye — Transaction Behavior Analysis System
## 🎥 Demo Video
[Watch Demo](https://drive.google.com/file/d/1qsoU0_g0F_RWmCaGQvrhCkEhwFKbsS1i/preview)

## Read complete breakdown
Notion: (https://cherry-dosa-8ac.notion.site/35581b39edfa8040bd3ef418694b919a?v=35581b39edfa80ca96d5000c4a4a88cb&source=copy_link)

**Built by Nisarg Trivedi | B.Tech CSE**

VaultEye is an end-to-end financial fraud detection system for internal bank and fintech operations teams. It scores every transaction using a trained machine learning model, assigns a risk level, and presents results on a live dashboard so analysts can act fast — without manually reviewing millions of rows.

---

## Table of Contents

1. [The Problem](#1-the-problem)
2. [The Solution — System Thinking](#2-the-solution--system-thinking)
3. [Architecture Overview](#3-architecture-overview)
4. [Data Layer — PaySim Dataset](#4-data-layer--paysim-dataset)
5. [Feature Engineering — What the Model Actually Sees](#5-feature-engineering--what-the-model-actually-sees)
6. [How XGBoost Works](#6-how-xgboost-works)
7. [ML Pipeline — Training to Inference](#7-ml-pipeline--training-to-inference)
8. [Backend — FastAPI](#8-backend--fastapi)
9. [Database — Local PostgreSQL](#9-database--local-postgresql)
10. [Frontend — React Dashboard](#10-frontend--react-dashboard)
11. [Authentication Flow](#11-authentication-flow)
12. [Data Flow — End to End](#12-data-flow--end-to-end)
13. [Risk Scoring System](#13-risk-scoring-system)
14. [Project Folder Structure](#14-project-folder-structure)
15. [How to Run the Project](#15-how-to-run-the-project)
16. [What Is Working](#16-what-is-working)
17. [What Is Planned for Phase 2](#17-what-is-planned-for-phase-2)
18. [The 60-Second Demo Flow](#18-the-60-second-demo-flow)
19. [Verifying the System is Working](#19-verifying-the-system-is-working)
20. [Troubleshooting](#20-troubleshooting)

---

## 1. The Problem

Banks and fintech companies process millions of transactions every day. The core challenge is not just detecting fraud — it is detecting it **fast enough, accurately enough, and at scale.**

Three existing approaches all fail in different ways:

| Approach | How it fails |
|----------|-------------|
| Rule-based systems | Fraudsters learn the rules and stay just below thresholds. A rule like "flag any transfer above ₹1,00,000" is trivially defeated by sending ₹99,999. |
| Manual review | One analyst can review maybe 200 transactions per day. A bank processes 2 million. The math doesn't work. |
| Single ML model without explainability | A black-box model that says "fraud" but can't say why is useless to a compliance team that needs to justify freezing someone's account. |

VaultEye solves all three problems simultaneously.

---

## 2. The Solution — System Thinking

Think of VaultEye as a **triage system** — the same concept hospitals use in emergency rooms.

In a busy emergency room, you don't treat every patient in the order they arrived. A nurse first assesses each patient and assigns a priority level: critical, urgent, or routine. Doctors then see patients in priority order. Nobody falls through the cracks, and the most dangerous cases get immediate attention.

VaultEye applies the exact same thinking to transactions:

1. Every transaction that enters the bank's system is **immediately scored** by the ML model — no waiting, no queue.
2. The model assigns a **fraud probability** (a number from 0.0 to 1.0) and a **risk level** (LOW, REVIEW, HIGH, CRITICAL).
3. Results are saved to the database and appear instantly on the analyst's dashboard.
4. The analyst sees a color-coded priority list and knows exactly where to focus — the red rows first, then orange, then amber. Green rows need no attention.

This is fraud triage at machine speed.

---

## 3. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        BROWSER                              │
│                                                             │
│   React + Vite (frontend, port 5173)                        │
│   ┌──────────────┐  ┌─────────────┐  ┌──────────────────┐  │
│   │  Login Page  │  │  Dashboard  │  │  Analytics Page  │  │
│   └──────────────┘  └─────────────┘  └──────────────────┘  │
│          │                │                    │            │
│          │ All API calls go through /api proxy             │
│          ▼                ▼                    ▼            │
│   ┌──────────────────────────────────────────────────────┐  │
│   │       Local Auth Shim (postgresql → localStorage)   │  │
│   └──────────────────────────────────────────────────────┘  │
│          │                                                   │
│          ▼                                                   │
│   ┌──────────────────────────────────────────────────────┐  │
│   │              Vite Dev Proxy (/api → :8000)           │  │
│   └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────┐
│              FastAPI Backend (port 8000)                 │
│                                                         │
│  POST /login              → issue JWT                   │
│  POST /score-transaction  → ML prediction + save        │
│  GET  /transactions       → history (last 10)           │
│  GET  /stats              → today's risk counts         │
│  GET  /charts/risk-distribution → all-time donut data   │
│  GET  /charts/volume      → 7-day bar chart data        │
│  GET  /model-info         → XGBoost metadata            │
│  GET  /health             → health check                │
└──────────┬──────────────────────┬───────────────────────┘
           │                      │
┌──────────▼──────────┐  ┌───────▼────────────────────────┐
│   XGBoost Model     │  │   PostgreSQL (local)            │
│   model.pkl         │  │   database: vaulteye_logs       │
│   features.pkl      │  │                                 │
│   8 engineered      │  │   tables:                       │
│   features          │  │     users (bcrypt passwords)    │
│                     │  │     transactions                │
└─────────────────────┘  └────────────────────────────────┘
```

**Key design change (post-migration):** All data — reads and writes — now flows exclusively through FastAPI. The frontend no longer queries the database directly. Every component uses the `api` Axios client, which attaches the locally-issued JWT to every request.

---

## 4. Data Layer — PaySim Dataset

PaySim is a synthetic mobile money transaction dataset generated to simulate real-world fraud patterns. The original has 6.3 million rows, but for this prototype we use a **balanced sample of 58,213 rows:**

- 50,000 normal transactions (class 0)
- 8,213 fraud transactions (class 1)

Why 8,213 fraud transactions specifically? Because that is every single fraud case in the original dataset. We kept all fraud and sampled normal transactions to keep training fast while preserving every real fraud pattern.

Each row in PaySim contains:

| Column | Meaning |
|--------|---------|
| `type` | Transaction type: PAYMENT, TRANSFER, CASH_OUT, DEBIT, CASH_IN |
| `amount` | Transaction amount |
| `nameOrig` | Sender account ID |
| `oldbalanceOrg` | Sender's balance BEFORE the transaction |
| `newbalanceOrig` | Sender's balance AFTER the transaction |
| `nameDest` | Receiver account ID |
| `oldbalanceDest` | Receiver's balance BEFORE |
| `newbalanceDest` | Receiver's balance AFTER |
| `isFraud` | **Ground truth label: 1 = fraud, 0 = normal** |

The `isFraud` column is the gold mine. We know exactly which transactions are fraud. This is why we use a **supervised** ML algorithm (XGBoost) rather than an unsupervised one — we have labeled training data, and supervised learning makes the most of it.

**An important observation in the data:** In PaySim, fraud ONLY occurs in `TRANSFER` and `CASH_OUT` type transactions. PAYMENT, DEBIT, and CASH_IN are never fraudulent in this dataset. This becomes a powerful signal in our features.

---

## 5. Feature Engineering — What the Model Actually Sees

Raw transaction data is not what the model trains on. We first transform the raw inputs into **8 engineered features** that capture the fraud signal more directly.

Think of feature engineering like translating raw sensor readings into meaningful measurements. A thermometer gives you raw voltage — you convert that to degrees Celsius. Similarly, we convert raw transaction fields into fraud signals.

Here are all 8 features and the fraud intuition behind each:

### Feature 1: `type_encoded`
We convert the transaction type string into an integer:
```
PAYMENT=0, TRANSFER=1, CASH_OUT=2, DEBIT=3, CASH_IN=4
```
ML models need numbers, not strings. The encoding keeps the different types distinct.

### Feature 2: `amount`
The raw transaction amount. Large amounts are more likely fraud targets in PaySim — fraud transactions tend to drain accounts completely rather than make small withdrawals.

### Feature 3: `balance_diff`
```
balance_diff = old_balance - new_balance - amount
```
In a legitimate transaction, the sender's balance should drop by exactly the amount sent. If someone sends ₹1,000 but their balance dropped by ₹50,000, something is wrong. A near-zero value means the books balance. A large value means money disappeared without explanation.

### Feature 4: `origin_zero`
```
origin_zero = 1 if new_balance == 0 else 0
```
Did the sender's account land on exactly zero? This is a classic account drain pattern — a fraudster moves every single rupee out of a victim's account. Legitimate transactions rarely leave accounts at exactly zero.

### Feature 5: `error_balance_orig`
```
error_balance_orig = new_balance - old_balance + amount
```
This is another accounting check on the sender side. For a clean debit, `new_balance = old_balance - amount`, so this formula gives zero. A non-zero value means the account balance doesn't explain the transaction — the books don't add up.

### Feature 6: `error_balance_dest`
The same accounting check on the receiver side. In our API, we don't collect receiver balances (the form only asks for sender info), so this is set to 0. The sender-side features carry enough signal to maintain 100% recall.

### Feature 7: `is_high_risk_type`
```
is_high_risk_type = 1 if type is TRANSFER or CASH_OUT else 0
```
In PaySim, fraud only happens in these two transaction types. This is a binary flag that directly encodes that domain knowledge. The model learns to weight this feature heavily.

### Feature 8: `drained_account`
```
drained_account = 1 if (old_balance > 0 AND new_balance == 0 AND is_high_risk_type == 1) else 0
```
This is the single most powerful fraud signal. It captures the specific pattern: account had money, it was a TRANSFER or CASH_OUT, and now the account is completely empty. Combines three signals into one definitive flag.

**The result:** When a transaction comes in, these 8 features are computed and passed to XGBoost as a single row of numbers: `[2, 95000, 0, 1, 0, 0, 1, 1]` for a CASH_OUT that drained an account of ₹95,000. The model scores it instantly.

---

## 6. How XGBoost Works

XGBoost stands for **eXtreme Gradient Boosting**. To understand it, build up from the simplest concept.

### Step 1: A Single Decision Tree

Imagine you're trying to predict fraud using only one rule. You look at the data and find the single best split: "If `drained_account == 1`, predict fraud. Otherwise, predict normal."

That's a decision tree with depth 1 — called a **stump**. It's fast but weak. A lot of fraud gets missed (low recall) and some normal transactions get flagged (low precision). One rule is never enough for a complex problem.

### Step 2: Make Many Weak Trees — Bagging vs Boosting

There are two ways to combine many weak trees:

**Bagging (Random Forest approach):** Train 100 trees independently on random subsets of data. Average their predictions. Each tree is equally weighted. This reduces variance — the model is less sensitive to noise.

**Boosting (XGBoost approach):** Train trees **sequentially**, where each new tree specifically focuses on the mistakes of the previous ones. Think of it like a student who keeps a notebook of every question they got wrong on practice tests, and specifically reviews those before the next exam.

### Step 3: Gradient Boosting — Following the Error Signal

Here's the boosting process in plain terms:

**Round 1:** Train tree #1 on all 58,213 transactions. It gets most right but misses some fraud cases.

**Round 2:** Calculate the **residuals** — how wrong was tree #1 on each transaction? Transactions it got very wrong get a higher "weight" of attention. Train tree #2 specifically to correct those residuals.

**Round 3:** Combine tree #1 and tree #2. Calculate new residuals. Train tree #3 on those.

**... repeat for N rounds (N = number of estimators).**

Each new tree corrects the errors of all previous trees combined. The final prediction is the **sum** of all trees' outputs, not an average — each tree contributes its correction.

The word "Gradient" means we use calculus (gradient descent) to find the direction that reduces error fastest at each step. The "gradient" tells each new tree where to focus.

### Step 4: What XGBoost Adds on Top

Pure gradient boosting can overfit — it keeps correcting errors until it memorizes training data. XGBoost adds several engineering improvements:

| Improvement | What it does |
|------------|-------------|
| **Regularization** | Penalizes overly complex trees (L1 and L2 terms in the objective) |
| **Subsampling** | Each tree only sees a random subset of rows and columns — like dropout in neural networks |
| **Approximate split finding** | Finds the best split point efficiently even on large datasets |
| **Column block structure** | Stores data in a format that makes cache access fast — the "extreme" in XGBoost |
| **Parallel processing** | Builds tree levels in parallel across CPU cores |

### Step 5: The Output — Probability, Not Just a Label

XGBoost doesn't just say "fraud" or "not fraud." It outputs a **probability** — a number between 0.0 and 1.0.

Under the hood, it uses a **sigmoid function** to convert its raw score into a probability:
```
probability = 1 / (1 + e^(-score))
```

A raw score of +5 → probability close to 1.0 (very confident fraud).
A raw score of -5 → probability close to 0.0 (very confident normal).
A raw score of 0 → probability of 0.5 (uncertain).

VaultEye uses this probability directly as the fraud_probability displayed in the dashboard.

### Step 6: Our Model's Performance

| Metric | Value | Meaning |
|--------|-------|---------|
| **Recall** | 1.00 (100%) | Every single fraud transaction in the test set was caught. Not one was missed. |
| **Precision** | 0.99 (99%) | 99 out of 100 flagged transactions are actually fraud. Almost no false alarms. |

Recall is the more important metric for fraud detection. A missed fraud (false negative) means real financial loss. A false alarm (false positive) is annoying but recoverable. Having both at near-100% is the ideal outcome.

---

## 7. ML Pipeline — Training to Inference

### Training Phase (done once, before the app)

```
PaySim CSV (58,213 rows)
        │
        ▼
pandas: load and filter
        │
        ▼
Feature engineering: compute 8 features for each row
        │
        ▼
Train/test split (80% train, 20% test)
        │
        ▼
XGBoost: fit on training data
        │
        ▼
Evaluate on test data → Recall 1.00, Precision 0.99
        │
        ▼
pickle.dump(model) → backend/ml/model.pkl
pickle.dump(feature_names) → backend/ml/features.pkl
```

`model.pkl` is the trained XGBoost model serialized to disk. `features.pkl` is the ordered list of feature names — this ensures the inference code always passes features in the same order the model was trained on.

### Inference Phase (runs on every API call)

```
POST /score-transaction
  { amount, type, old_balance, new_balance }
        │
        ▼
predict.py: engineer_features()
  → compute all 8 features
  → build numpy array of shape (1, 8)
        │
        ▼
model.predict_proba(features)
  → [[prob_normal, prob_fraud]]
  → take index [0][1] = fraud_probability
        │
        ▼
Apply threshold:
  < 0.3  → LOW
  < 0.6  → REVIEW
  < 0.8  → HIGH
  ≥ 0.8  → CRITICAL
        │
        ▼
Return { fraud_probability, risk_level }
```

The model is loaded into memory once when FastAPI starts. Every subsequent inference is just a numpy array multiplication across a few hundred decision trees — it completes in under 5 milliseconds.

---

## 8. Backend — FastAPI

FastAPI is the Python web framework that exposes the ML model as a REST API. It handles the complete request lifecycle: authenticate the user, score the transaction, persist the result, and return the response.

### Endpoints

| Method | Path | Auth | What it does |
|--------|------|------|-------------|
| `POST` | `/login` | None | Validate credentials, return JWT |
| `POST` | `/score-transaction` | JWT | ML scoring + save to PostgreSQL |
| `GET` | `/transactions` | JWT | Last 10 transactions |
| `GET` | `/stats` | JWT | Dashboard counts for today |
| `GET` | `/charts/risk-distribution` | JWT | All-time donut chart data |
| `GET` | `/charts/volume` | JWT | 7-day bar chart data |
| `GET` | `/model-info` | None | XGBoost model metadata |
| `GET` | `/health` | None | Health check |

### Authentication Middleware

Every protected endpoint goes through `get_current_user()`:

```
Request arrives with Authorization: Bearer <jwt>
        │
        ▼
HTTPBearer extracts the token string
        │
        ▼
python-jose: jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
  → Verifies signature locally using JWT_SECRET from .env
  → Extracts { sub: user_id, email, exp }
  → Raises JWTError if token is expired or tampered
        │
        ▼
If valid: FastAPI proceeds to the route handler
If invalid: FastAPI returns 401 Unauthorized
```

The JWT is signed and verified entirely locally — no external auth service required.

### Pydantic Models

FastAPI uses Pydantic to validate all inputs and outputs automatically:

- `TransactionInput` — validates the scoring request (amount > 0, type is a string, etc.)
- `ScoreResult` — structures the response (fraud_probability, risk_level, transaction_id)
- `TransactionRecord` — structures each row returned from history queries
- `StatsResult` — structures the dashboard counts

If the request body is missing a required field, FastAPI automatically returns a 422 with a clear error message. No manual validation code needed.

### CORS Configuration

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

In production this would be tightened to the specific frontend domain. For the prototype, `*` is acceptable since all sensitive operations are gated by JWT.

---

## 9. Database — Local PostgreSQL

### Why We Migrated from Supabase

VaultEye originally used **Supabase** (managed PostgreSQL + auth-as-a-service). The original Supabase instance was compromised and decommissioned. The system was fully migrated to a **local PostgreSQL** setup with self-managed JWT authentication.

**What changed in the migration:**

| Component | Before (Supabase) | After (Local PostgreSQL) |
|---|---|---|
| Database host | Supabase cloud (ap-south-1) | `localhost:5432` |
| Auth | Supabase Auth service | `python-jose` HS256 JWT |
| Passwords | Managed by Supabase | bcrypt via `passlib` |
| Frontend data | Direct `supabase.from().select()` | All calls via FastAPI `api.get()` |
| DB driver | Supabase JS/Python client | `psycopg2-binary` |

### Database Schema

```sql
-- vaulteye_logs database

CREATE TABLE users (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    email           TEXT        UNIQUE NOT NULL,
    hashed_password TEXT        NOT NULL,
    created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE transactions (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    amount              FLOAT       NOT NULL,
    type                TEXT        NOT NULL,
    old_balance         FLOAT       NOT NULL,
    new_balance         FLOAT       NOT NULL,
    fraud_probability   FLOAT       NOT NULL,
    risk_level          TEXT        NOT NULL,
    created_at          TIMESTAMPTZ DEFAULT now()
);
```

Every time an analyst scores a transaction, one row is inserted into `transactions`. The `id` is a UUID auto-generated by PostgreSQL. `created_at` is auto-filled to the current UTC timestamp.

### For Production Deployment

For production, only `DATABASE_URL` in `.env` needs to change — the codebase is fully database-agnostic:

```env
# Local development
DATABASE_URL=postgresql://postgres:password@localhost:5432/lineage

# Railway (production example)
DATABASE_URL=postgresql://user:pass@host.railway.app:5432/railway

# Render (production example)
DATABASE_URL=postgresql://user:pass@host.render.com:5432/vaulteye
```

---

## 10. Frontend — React Dashboard

The frontend is built with React (using Vite as the build tool) and styled with pure inline styles following the REDESIGN spec — a dark Vercel/GitHub aesthetic.

### Pages

**Login (`/login`):**
- Centered card on deep charcoal background
- Email and password fields connecting to the backend `/login` endpoint
- On success, JWT is stored in localStorage, user is redirected to dashboard
- No register page — single analyst account in prototype

**Dashboard (`/dashboard`):**
- Summary cards showing total, critical, high, and low risk counts (all-time)
- Score Transaction form — the main analyst tool
- Recent Transactions table with filter, sort, and modal detail view

**Analytics (`/charts`):**
- Donut chart showing all-time risk distribution
- Bar chart showing transaction volume for the last 7 days
- Each bar colored by the dominant risk level of that day

**About (`/about`):**
- System documentation: what VaultEye does and why
- ML pipeline stats: model, dataset, recall, precision
- Engineered features reference table
- Risk level thresholds and recommended actions

### Component Architecture

```
App.jsx (router + auth guard)
├── Login.jsx
├── Dashboard.jsx
│   ├── Sidebar.jsx (nav + model status + user info)
│   ├── TopBar.jsx (breadcrumb + system status + logout)
│   ├── SummaryCards.jsx (4 stat cards → GET /charts/risk-distribution)
│   ├── ScoreForm.jsx (form → POST /score-transaction → result panel)
│   │   ├── Toast.jsx (slide-in notification)
│   │   ├── ScoreBar.jsx (colored progress bar)
│   │   └── RiskBadge.jsx (colored pill badge)
│   └── HistoryTable.jsx (GET /transactions + filters + modal)
│       ├── FilterBar.jsx (risk/type filter pills)
│       ├── ScoreBar.jsx
│       ├── RiskBadge.jsx
│       └── TransactionModal.jsx (detail view on row click)
├── Charts.jsx
│   ├── Sidebar.jsx
│   ├── TopBar.jsx
│   ├── RiskDonut (GET /charts/risk-distribution)
│   └── VolumeBar (GET /charts/volume)
└── About.jsx
    ├── Sidebar.jsx
    └── TopBar.jsx
```

### Key Frontend Libraries

| Library | Version | Purpose |
|---------|---------|---------|
| React | 19 | UI component framework |
| React Router | 7 | Client-side routing between pages |
| Axios | 1 | HTTP client for all FastAPI calls |
| Chart.js + react-chartjs-2 | 4/5 | Donut and bar charts on Analytics page |
| Vite | latest | Build tool + dev server with proxy |
| Tailwind CSS (v4) | latest | Utility classes (minimal use — most styles are inline) |

### Vite Proxy

The Vite dev server is configured to proxy any request starting with `/api` to FastAPI:

```javascript
// vite.config.js
proxy: {
  '/api': {
    target: 'http://127.0.0.1:8000',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api/, ''),
  }
}
```

This means the browser never makes a cross-origin request to FastAPI. From the browser's perspective, everything comes from `localhost:5173`. No CORS issues.

---

## 11. Authentication Flow

```
User enters email + password on Login page
        │
        ▼
supabase.auth.signInWithPassword({ email, password })
  (local shim — calls POST /api/login internally)
        │
        ▼ (FastAPI /login endpoint)
bcrypt verify: pwd_context.verify(password, hashed_password from DB)
If match → sign JWT with python-jose:
  { sub: user_id, email, exp: now + 24h }
  signed with JWT_SECRET (HS256)
Returns { access_token, token_type: "bearer" }
        │
        ▼
Local shim stores JWT in localStorage:
  key: "vaulteye_token"
  key: "vaulteye_email"
        │
        ▼
React Router navigates to /dashboard
ProtectedRoute checks: supabase.auth.getSession()
  (reads localStorage) → session exists → render Dashboard
        │
        ▼
When analyst submits score form or loads data:
Axios interceptor reads localStorage.getItem("vaulteye_token")
Attaches to Authorization: Bearer header automatically
FastAPI receives request → python-jose decodes JWT locally
If valid → proceed | If invalid/expired → 401
        │
        ▼
Logout: supabase.auth.signOut()
  (local shim) → removes both localStorage keys
  → React navigates to /login
```

Demo credentials:
- Email: `fraud.analyst@vaulteye.com`
- Password: set via `create_user.py` or reset via `reset_password.py`

---

## 12. Data Flow — End to End

Here is the complete journey of one transaction from form submit to dashboard display:

```
1. ANALYST fills form:
   Amount: 95000 | Type: CASH_OUT | Old Balance: 95000 | New Balance: 0

2. REACT calls:
   api.post('/api/score-transaction', { amount, type, old_balance, new_balance })
   (Axios interceptor auto-attaches: Authorization: Bearer <jwt>)

3. VITE PROXY rewrites to:
   POST http://127.0.0.1:8000/score-transaction
   Authorization: Bearer <jwt>

4. FASTAPI receives request:
   → HTTPBearer extracts JWT
   → python-jose: jwt.decode(token, JWT_SECRET) confirms token is valid

5. predict.py engineers features:
   type_encoded      = 2          (CASH_OUT)
   amount            = 95000
   balance_diff      = 95000 - 0 - 95000 = 0
   origin_zero       = 1          (new_balance is 0)
   error_balance_orig = 0 - 95000 + 95000 = 0
   error_balance_dest = 0
   is_high_risk_type = 1          (CASH_OUT is high risk)
   drained_account   = 1          (had money, now zero, high risk type)

   Features array: [2, 95000, 0, 1, 0, 0, 1, 1]

6. XGBoost model:
   model.predict_proba([[2, 95000, 0, 1, 0, 0, 1, 1]])
   → [[0.00003, 0.99997]]
   → fraud_probability = 0.9997 ≈ 1.00
   → risk_level = "CRITICAL" (≥ 0.8)

7. FASTAPI saves to PostgreSQL (psycopg2):
   INSERT INTO transactions (amount, type, old_balance, new_balance,
     fraud_probability, risk_level)
   VALUES (95000, 'CASH_OUT', 95000, 0, 1.0, 'CRITICAL')
   RETURNING id → "some-uuid"

8. FASTAPI returns to React:
   { fraud_probability: 1.0, risk_level: "CRITICAL", transaction_id: "..." }

9. REACT shows result panel:
   Score bar fills to 100% in red
   CRITICAL badge glows red
   "✓ Saved" confirmation

10. refreshKey increments → SummaryCards re-fetches GET /charts/risk-distribution
    HistoryTable re-fetches GET /transactions
    → Cards update: Critical count goes up by 1
    → Table shows new row at top with CRITICAL badge
```

---

## 13. Risk Scoring System

| Score Range | Risk Level | Color | Action |
|-------------|------------|-------|--------|
| 0.0 – 0.29 | LOW | Green `#3FB950` | No action required |
| 0.3 – 0.59 | REVIEW | Amber `#F0B429` | Monitor for 48 hours |
| 0.6 – 0.79 | HIGH | Orange `#FF8C00` | Investigate within 24 hours |
| 0.8 – 1.0 | CRITICAL | Red `#FF4444` | Freeze account immediately |

The thresholds are calibrated to the PaySim dataset. Because XGBoost on PaySim is extremely confident (outputs near 0.0 or near 1.0), most real transactions will land in LOW or CRITICAL — the REVIEW and HIGH ranges are for edge cases and ambiguous inputs.

---

## 14. Project Folder Structure

```
VaultEye/
│
├── CLAUDE.md                    ← Project context for AI assistant
├── REDESIGN.md                  ← Dark theme design specification
├── README.md                    ← This file
├── .env                         ← Backend secrets (never commit)
├── .env.example                 ← Template for .env
├── .gitignore
│
├── backend/
│   ├── main.py                  ← FastAPI app, CORS, router registration
│   ├── db.py                    ← psycopg2 connection helper (get_conn)
│   ├── schema.sql               ← DDL: CREATE TABLE users + transactions
│   ├── requirements.txt         ← Python dependencies
│   ├── create_user.py           ← One-time: create demo analyst account
│   ├── reset_password.py        ← Admin CLI: secure password reset with audit log
│   ├── verify_database.py       ← Check DB connection, tables, row counts
│   ├── verify_api.py            ← Test all API endpoints end-to-end
│   ├── verify_all.py            ← Full system verification report
│   ├── verify_frontend.py       ← Manual browser testing guide
│   │
│   ├── ml/
│   │   ├── model.pkl            ← Trained XGBoost model (binary)
│   │   ├── features.pkl         ← Feature name list (preserves order)
│   │   └── predict.py           ← Feature engineering + inference + model info
│   │
│   ├── routes/
│   │   ├── auth.py              ← POST /login
│   │   ├── info.py              ← GET /health, GET /model-info
│   │   ├── score.py             ← POST /score-transaction
│   │   ├── transactions.py      ← GET /transactions
│   │   └── stats.py             ← GET /stats, /charts/risk-distribution, /charts/volume
│   │
│   ├── middleware/
│   │   └── auth.py              ← JWT verification via python-jose
│   │
│   └── models/
│       └── transaction.py       ← Pydantic input/output models
│
└── frontend/
    ├── vite.config.js           ← Vite build config + FastAPI proxy
    ├── package.json
    │
    └── src/
        ├── main.jsx             ← React entry point
        ├── App.jsx              ← Router + ProtectedRoute auth guard
        ├── index.css            ← Global dark theme base styles
        │
        ├── lib/
        │   ├── supabase.js      ← Local auth shim (localStorage + /login)
        │   ├── api.js           ← Axios instance with JWT interceptor
        │   └── risk.js          ← Color constants for all risk levels
        │
        ├── pages/
        │   ├── Login.jsx
        │   ├── Dashboard.jsx
        │   ├── Charts.jsx
        │   └── About.jsx
        │
        └── components/
            ├── Sidebar.jsx          ← Fixed left nav, model status, user info
            ├── TopBar.jsx           ← Breadcrumb, system status, logout
            ├── SummaryCards.jsx     ← 4 stat cards (GET /charts/risk-distribution)
            ├── ScoreForm.jsx        ← Score form + result panel + toast
            ├── HistoryTable.jsx     ← Last 10 transactions (GET /transactions)
            ├── FilterBar.jsx        ← Risk/type filter pills for table
            ├── TransactionModal.jsx ← Detailed transaction view on row click
            ├── RiskBadge.jsx        ← Colored risk level pill
            ├── ScoreBar.jsx         ← Colored score bar (0–100%)
            └── Toast.jsx            ← Slide-in notification after scoring
```

---

## 15. How to Run the Project

You need two terminals running simultaneously: one for FastAPI, one for React.

### Prerequisites

- Python 3.10+ with pip
- Node.js 18+ with npm
- PostgreSQL 14+ installed and running locally
- Git

### Local PostgreSQL Setup (for demo)

**Step 1 — Create the database**

```bash
psql -U postgres -c "CREATE DATABASE vaulteye_logs;"
```

**Step 2 — Apply the schema**

```bash
psql -U postgres -d vaulteye_logs -f backend/schema.sql
```

Expected output:
```
CREATE EXTENSION
CREATE TABLE
CREATE TABLE
```

**Step 3 — Configure environment variables**

Create `.env` in the project root:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/lineage
JWT_SECRET=your-long-random-secret
ADMIN_SECRET=your-admin-secret
```

Generate secure secrets:
```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

**Step 4 — Create the demo analyst account**

```bash
cd backend
python create_user.py
```

Expected output:
```
[OK] User created: fraud.analyst@vaulteye.com
  User ID: <uuid>
```

**Step 5 — Verify database setup**

```bash
python verify_database.py
```

---

### Backend Setup

```bash
# Navigate to the backend directory
cd backend

# Create and activate a virtual environment (first time only)
python -m venv venv

# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

# Install dependencies (first time only)
pip install -r requirements.txt

# Start the server
uvicorn main:app --reload
```

FastAPI will be available at `http://127.0.0.1:8000`
Interactive API docs at `http://127.0.0.1:8000/docs`

---

### Frontend Setup

```bash
cd frontend

# Install dependencies (first time only)
npm install

# Start the dev server
npm run dev
```

React will be available at `http://localhost:5173`

---

### Login

Open `http://localhost:5173` in your browser.

```
Email:    fraud.analyst@vaulteye.com
Password: (set during create_user.py or reset via reset_password.py)
```

---

## 16. What Is Working

| Feature | Status | Notes |
|---------|--------|-------|
| Local JWT Auth (login/logout) | ✅ | HS256 JWT, bcrypt passwords, 24h expiry |
| Protected routes | ✅ | All pages redirect to login if no session |
| Score Transaction form | ✅ | Requires FastAPI running |
| XGBoost ML inference | ✅ | Recall 1.00, Precision 0.99 |
| Save to PostgreSQL | ✅ | Every scored transaction persisted locally |
| Summary cards | ✅ | GET /charts/risk-distribution, all-time counts |
| History table | ✅ | GET /transactions, last 10, newest first |
| Risk/type filters | ✅ | Client-side, instant, no extra queries |
| Transaction detail modal | ✅ | Click any row for full detail view |
| Risk badge + score bar | ✅ | Color coded per risk level |
| Toast notifications | ✅ | Slide-in after scoring, auto-dismiss in 3s |
| Export CSV | ✅ | Downloads last 10 transactions as CSV |
| Analytics — Donut chart | ✅ | GET /charts/risk-distribution, all-time |
| Analytics — Bar chart | ✅ | GET /charts/volume, last 7 days |
| About page | ✅ | System docs + ML pipeline + risk reference |
| Sidebar with status | ✅ | Live indicator + model status |
| Responsive layout | ✅ | Sidebar collapses on mobile |
| Dark theme | ✅ | Full Vercel/GitHub dark aesthetic |
| Admin password reset | ✅ | CLI tool with ADMIN_SECRET gate + audit log |
| Verification suite | ✅ | verify_database.py, verify_api.py, verify_all.py |

---

## 17. What Is Planned for Phase 2

| Feature | What it adds |
|---------|-------------|
| **Isolation Forest** | Geometric anomaly detection — catches fraud that looks statistically unusual even without a label. Adds `anomaly_score` as an XGBoost input feature. |
| **K-Means Clustering** | Groups customers by transaction behavior. A customer suddenly transacting outside their normal cluster is a soft fraud signal. Adds `cluster_id` as a feature. |
| **DBSCAN** | Density-based clustering to detect fraud rings — groups of accounts coordinating to move money together. Adds `ring_flag`. |
| **Additional roles** | Risk Manager (read-only dashboards), Auditor (read-only logs), Super Admin (full access + user management) |
| **Row Level Security** | PostgreSQL RLS policies so analysts only see what their role allows |
| **Rate limiting** | Max 5 login attempts per minute per IP |
| **httpOnly cookies** | Store JWT in httpOnly cookie instead of localStorage — prevents XSS token theft |
| **Audit log** | INSERT-only tamper-proof log of all analyst actions |
| **Real-time transaction feed** | Live stream of transactions coming in every 2 seconds (simulated generator) |
| **HTTPS** | Enforced in production deployment |

---

## 18. The 60-Second Demo Flow

Practice this until it runs perfectly 3 times in a row.

**Step 1** — Open browser. Show the login page. Type:
```
Email:    fraud.analyst@vaulteye.com
Password: VaultEye@2024
```
Click Sign In.

**Step 2** — Dashboard loads. Point to the 4 summary cards at the top — Total, Critical, High, Low. Point to the history table with color-coded rows.

**Step 3** — Fill the score form:
```
Amount:      95000
Type:        CASH_OUT
Old Balance: 95000
New Balance: 0
```

**Step 4** — Click "⚡ Analyze." The score bar fills to 100%. The CRITICAL badge appears in red with a glow. The fraud probability shows 100.0%.

**Step 5** — The new CRITICAL row appears at the top of the history table in red. The Critical card count increases by 1. All live.

**Step 6** — Fill another transaction:
```
Amount:      500
Type:        PAYMENT
Old Balance: 10000
New Balance: 9500
```

**Step 7** — Click "⚡ Analyze." Score bar stays near 0%. LOW RISK badge in green. Different transaction, different signal, instantly distinguished.

**Step 8** — Navigate to Analytics. Show the donut chart updating — the CRITICAL slice reflects the new transaction. Show the bar chart.

**Step 9** — Say:
> "Same ML model. XGBoost distinguishing a fraudulent account drain from a normal payment in real time. Every transaction scored, every result stored, every analyst always seeing the full picture."

---

## 19. Verifying the System is Working

### Full automated check (uvicorn must be running)

```bash
cd backend
python verify_all.py
```

Expected output:
```
=======================================================
  === VAULTEYE SYSTEM VERIFICATION ===
=======================================================

  [1/3] DATABASE VERIFICATION
  -------------------------------------------------------
  ✓ Connected to 'vaulteye_logs'
  ✓ Tables created: 2/2
  ✓ Sample data loaded: X transaction(s)
  ✓ Users table: 1 user(s)
  Status: OK

  [2/3] API VERIFICATION
  -------------------------------------------------------
  ✓ FastAPI running on http://localhost:8000
  ✓ Health check: OK
  ✓ Authentication: JWT received
  ✓ Model loaded: XGBClassifier (8 features)
  ✓ Prediction endpoint: Working
  ✓ Transactions endpoint: X record(s) returned
  Status: OK

  [3/3] FRONTEND VERIFICATION
  -------------------------------------------------------
  ⚠ Cannot auto-test browser (manual check required)
    See: verify_frontend.py for step-by-step instructions
  Manual Status: [User will verify]

=======================================================
  === FINAL RESULT ===
=======================================================
  Database  : ✓ OK
  API       : ✓ OK
  Frontend  : ⚠ Manual check required
  Model     : ✓ OK

  ✓ ALL SYSTEMS OK
```

### Database only

```bash
cd backend
python verify_database.py
```

### API endpoints only

```bash
cd backend
python verify_api.py
```

### Manual frontend guide

```bash
cd backend
python verify_frontend.py
```

---

## 20. Troubleshooting

### `ModuleNotFoundError: No module named 'passlib'`
```bash
cd backend
venv\Scripts\pip install "passlib[bcrypt]==1.7.4" "bcrypt==4.0.1"
```

### `error reading bcrypt version` / `password cannot be longer than 72 bytes`
bcrypt 5.x is incompatible with passlib 1.7.4. Downgrade (stop uvicorn first):
```bash
venv\Scripts\pip install "bcrypt==4.0.1"
```

### `FATAL: password authentication failed for user "postgres"`
Your `DATABASE_URL` password is wrong. Update `.env`:
```env
DATABASE_URL=postgresql://postgres:YOUR_ACTUAL_PASSWORD@localhost:5432/lineage
```

### `connection refused` on port 5432
PostgreSQL is not running. Start it:
- **Windows:** Open Services → `postgresql-x64-XX` → Start
- **macOS:** `brew services start postgresql`

### `connection refused` on port 8000
Uvicorn is not running. Start it:
```bash
cd backend && venv\Scripts\uvicorn main:app --reload
```

### Login returns 500 Internal Server Error
The `users` table is empty or doesn't exist:
```bash
psql -U postgres -d vaulteye_logs -f backend/schema.sql
cd backend && python create_user.py
```

### Dashboard shows no data / charts are blank
Make sure uvicorn is running and you are logged in. Open DevTools (F12) → Console tab and check for red errors. All data fetching goes through `GET /api/charts/risk-distribution` and `GET /api/transactions` — if uvicorn is down, these return network errors.

### Forgot the analyst password
```bash
cd backend
python reset_password.py
# Enter ADMIN_SECRET from .env when prompted
# Enter the email to reset
# Enter a new strong password (min 12 chars, upper, lower, digit, special)
```
Every reset is logged to `backend/password_reset.log` with a UTC timestamp.

### Verify everything at once
```bash
cd backend
python verify_all.py
```

---

## Tech Stack Summary

| Layer | Technology | Why |
|-------|-----------|-----|
| ML Model | XGBoost | Supervised learning with labeled PaySim data. Best-in-class on tabular fraud datasets. |
| Feature Engineering | pandas + numpy | 8 domain-informed features extract the fraud signal from raw transaction fields. |
| Backend API | FastAPI + Python | Fast async framework. Pydantic for validation. Uvicorn for ASGI serving. |
| Authentication | python-jose + passlib | Self-contained JWT (HS256) + bcrypt password hashing. No external auth service. |
| Database | PostgreSQL (local) | Standard managed Postgres. Fully portable via DATABASE_URL. |
| DB Driver | psycopg2-binary | Mature, reliable Python PostgreSQL adapter. |
| Frontend | React 19 + Vite | Component-based UI. Vite for fast dev builds and proxy configuration. |
| Charts | Chart.js | Donut and bar charts with dark theme customization. |
| Routing | React Router 7 | Client-side navigation with protected route guards. |
| HTTP Client | Axios | Interceptor-based JWT attachment on every API request. |
| Styling | Inline styles + Tailwind | Dark Vercel/GitHub aesthetic. Color communicates status, not decoration. |

---

*VaultEye — Built as a B.Tech CSE capstone project demonstrating end-to-end ML system design: from raw PaySim data to a production-style fraud intelligence dashboard.*
