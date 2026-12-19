Add these features to VaultEye:

1. TRANSACTION DETAIL MODAL
Clicking any row in history table opens a modal:
- Transaction ID (uuid, first 8 chars shown)
- Amount, Type, Old Balance, New Balance
- Fraud Probability: large colored number
- Risk Level: large colored badge
- Score Bar: full width colored
- Feature Analysis section showing:
  "Account Drained: Yes/No"
  "High Risk Type: Yes/No"  
  "Balance Anomaly: Yes/No"
- Recommended Action based on risk level:
  CRITICAL: "Freeze account immediately"
  HIGH: "Investigate within 24 hours"
  REVIEW: "Monitor for 48 hours"
  LOW: "No action required"
- Close button top right
- Dark overlay behind modal

2. FILTER BAR above history table
Row of filter pills:
- Risk: All | Critical | High | Review | Low
- Type: All | CASH_OUT | TRANSFER | PAYMENT
Active filter: #1D4ED8 bg white text
Inactive: #F1F5F9 bg #374151 text
Filters apply instantly, no page reload

3. EXPORT CSV BUTTON
Top right of history table card header
"⬇ Export CSV" button — small, outlined style
Downloads all transactions from Supabase as CSV
Columns: Time, Amount, Type, 
Fraud Probability, Risk Level

4. SYSTEM STATUS in sidebar
Below nav items, above user card:
Small section with:
"MODEL STATUS" label 10px uppercase #475569
Green dot + "Active" #22C55E 12px
"XGBoost Classifier" #94A3B8 11px
"PaySim Dataset" #94A3B8 11px

5. ABOUT PAGE  
New nav item: ℹ️ About
Simple page with 3 cards:

Card 1 — About VaultEye:
What it is, what problem it solves,
who it is built for

Card 2 — ML Pipeline:
XGBoost trained on PaySim
58,213 transactions (8,213 fraud)
Recall: 100% | Precision: 99%
7 engineered features listed

Card 3 — Risk Levels:
Table showing all 4 risk levels,
score range, color, recommended action

6. TOAST NOTIFICATIONS
Bottom right corner toast after scoring:
CRITICAL/HIGH: red/orange toast with warning icon
REVIEW: amber toast
LOW: green toast with checkmark
Auto dismisses after 3 seconds
Smooth slide in from right

7. LOADING STATE on Score button
After clicking Score Transaction:
Button shows spinner + "Analyzing..." text
Disabled during loading
Result appears after API returns

Build all 7 features now.
Keep all existing design system colors.
Explain each feature before building it.