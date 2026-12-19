## FILE 2: verify_api.py inside backend folder
Purpose: Test FastAPI backend endpoints
Content:
- Make HTTP requests to FastAPI (http://localhost:8000)
- Test key endpoints:
  * GET /health → Should return 200 OK
  * POST /predict → Send sample transaction, get fraud prediction
  * GET /transactions → Get list of transactions
  * GET /model-info → Get model metadata
- For /predict endpoint:
  * Send realistic sample transaction (from database)
  * Verify response has: prediction (0/1), confidence (0-1)
  * Show the prediction result
- Handle errors gracefully
- Print results in a clear format
Usage: python verify_api.py
Expected output: ✓ FastAPI Health Check: OK (200)
✓ Model Prediction Test:
Input: {transaction details}
Prediction: FRAUD (confidence: 0.95)
✓ Response received successfully
✓ Transactions List: 100 transactions returned
✓ Model Info: XGBoost model loaded, features: 11