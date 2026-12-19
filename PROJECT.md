This is now a final college project submission,
not just a quick prototype demo.

Current state:
- Score form works and returns fraud probability ✅
- Model is accurate (Recall 1.00) ✅
- Supabase saving transactions ✅

What is missing that must be added now:

1. DASHBOARD SUMMARY CARDS
4 cards at top of dashboard showing live counts:
- Total Transactions Scored
- Critical Risk count (red)
- High Risk count (orange)  
- Low Risk count (green)
Pull these counts from GET /stats endpoint.
Update automatically after each new score.

2. TRANSACTION HISTORY TABLE
Below the score form:
- Last 10 transactions from Supabase
- Columns: Time, Amount, Type, Score Bar, Risk Badge
- Color coded rows by risk level
- Refreshes automatically after new transaction scored
- Empty state message if no transactions yet

3. CHARTS PAGE (separate page)
Chart 1 — Risk Distribution Donut:
- Shows count of CRITICAL/HIGH/REVIEW/LOW
- Live data from Supabase
- Legend with counts

Chart 2 — Transaction Volume Bar:
- Last 7 days transaction counts
- Color coded bars

4. NAVIGATION
Sidebar nav links must actually work:
- Dashboard → shows cards + form + table
- Charts → shows both charts
- Logout → clears session, returns to login

5. PROFESSIONAL UI
Apply the complete redesign instructions
already given. Must look like a real
fintech product.

Build all of these now. Explain every
component before writing it.