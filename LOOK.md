## FILE 3: verify_frontend.py (Optional - Browser based)
Purpose: Instructions for manual frontend verification
Content:
- Step-by-step guide to test React UI:
  1. Open http://localhost:3000 in browser
  2. Check if UI loads without errors (open DevTools: F12)
  3. Navigate to transaction input form
  4. Fill in sample transaction details
  5. Click "Predict Fraud"
  6. Verify prediction appears (fraud/legit + confidence)
  7. Check React console for errors (DevTools → Console tab)
  8. Test 3-5 predictions to verify consistency
- Signs of working:
  ✓ UI loads without errors
  ✓ Form submits data to backend
  ✓ Predictions appear within 1-2 seconds
  ✓ No red errors in console
- Signs of problems:
  ✗ Network errors in console
  ✗ "Connection refused" message
  ✗ Predictions taking >5 seconds
  ✗ Always same prediction regardless of input

## FILE 4: verify_all.py
Purpose: Run all checks in one command
Content:
- Import and run verify_database.py checks
- Import and run verify_api.py checks
- Combine results into a final report
- Show overall system status: ✓ ALL SYSTEMS OK or ✗ ISSUES FOUND
- Show step-by-step what's working and what's not
Usage: python verify_all.py
Expected output: 
=== VAULTEYE SYSTEM VERIFICATION ===
[1/3] DATABASE VERIFICATION
✓ Connected to vaulteye_local
✓ Tables created: 3/3
✓ Sample data loaded: 100 transactions
Status: OK
[2/3] API VERIFICATION
✓ FastAPI running on http://localhost:8000
✓ Health check: OK
✓ Model loaded: XGBoost (11 features)
✓ Prediction endpoint: Working
Status: OK
[3/3] FRONTEND VERIFICATION
⚠ Cannot auto-test browser (manual check required)
See: verify_frontend.py for manual steps
Manual Status: [User will verify]
=== FINAL RESULT ===
Database: ✓ OK
API: ✓ OK
Frontend: ⚠ Manual check required
Model: ✓ OK