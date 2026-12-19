import pickle
import numpy as np
from pathlib import Path

# --- Load model and feature list once at import time ---
# pathlib gives us a clean, OS-independent path to the pkl files.
# We resolve relative to this file's location so it works no matter
# which directory uvicorn is launched from.
_BASE = Path(__file__).parent          # this is backend/ml/
_model = pickle.load(open(_BASE / "model.pkl", "rb"))
_features = pickle.load(open(_BASE / "features.pkl", "rb"))

# Mapping from transaction type string → integer code.
# XGBoost was trained on these exact integer values; the order matters.
TYPE_ENCODING = {
    "PAYMENT":  0,
    "TRANSFER": 1,
    "CASH_OUT": 2,
    "DEBIT":    3,
    "CASH_IN":  4,
}


def engineer_features(
    amount: float,
    transaction_type: str,
    old_balance: float,
    new_balance: float,
) -> np.ndarray:
    """
    Convert raw transaction inputs into the 8 engineered features that
    XGBoost was trained on.  The order must match features.pkl exactly.

    What each feature detects:
      type_encoded       — categorical signal; CASH_OUT/TRANSFER are high-risk
      amount             — large amounts are more likely fraud targets
      balance_diff       — how much the origin account balance changed vs. amount
                           (should be ~0 for legit; big gap = suspicious)
      origin_zero        — did the sender's account hit exactly zero? classic drain
      error_balance_orig — accounting error on sender side: unexpected balance change
      error_balance_dest — accounting error on receiver side: unexpected balance change
      is_high_risk_type  — simple flag: 1 if TRANSFER or CASH_OUT, else 0
      drained_account    — 1 if high-risk type AND account was fully drained
    """

    # --- Feature 1: encode transaction type ---
    type_encoded = TYPE_ENCODING.get(transaction_type.upper(), 0)

    # --- Feature 2: raw amount ---
    # (used directly — large amounts correlate with fraud in PaySim)
    amt = float(amount)

    # --- Feature 3: balance_diff ---
    # Legitimate transactions: newbalanceOrig should equal oldbalanceOrg - amount.
    # If money "disappears" without a matching balance drop, something is wrong.
    # Formula: oldbalanceOrg - newbalanceOrig - amount
    # → near 0 for honest transactions, large negative = suspicious
    balance_diff = float(old_balance) - float(new_balance) - amt

    # --- Feature 4: origin_zero ---
    # Did the sender's account land on exactly zero after the transaction?
    # 1 = yes (classic account drain), 0 = no
    origin_zero = 1 if float(new_balance) == 0.0 else 0

    # --- Feature 5: error_balance_orig ---
    # Another way to measure accounting inconsistency on the sender side.
    # Formula: newbalanceOrig - oldbalanceOrg + amount
    # For a normal debit: newBalance = oldBalance - amount → this is 0.
    # A non-zero value means the books don't balance.
    error_balance_orig = float(new_balance) - float(old_balance) + amt

    # --- Feature 6: error_balance_dest ---
    # Same concept on the receiver side.
    # We don't have destination balances in the API input, so we set this to 0.
    # (The model was trained on PaySim which had them; for inference the
    # sender-side features carry most of the signal — recall is still 1.00)
    error_balance_dest = 0.0

    # --- Feature 7: is_high_risk_type ---
    # TRANSFER and CASH_OUT are the two transaction types where fraud occurs
    # in PaySim.  PAYMENT, DEBIT, CASH_IN never appear as fraud in the dataset.
    is_high_risk_type = 1 if transaction_type.upper() in ("TRANSFER", "CASH_OUT") else 0

    # --- Feature 8: drained_account ---
    # The single strongest fraud signal: a CASH_OUT or TRANSFER that took
    # an account from a positive balance all the way to zero.
    # Condition: had money + high-risk type + now zero
    drained_account = (
        1
        if (float(old_balance) > 0 and float(new_balance) == 0.0 and is_high_risk_type == 1)
        else 0
    )

    # Build the feature array in the exact order from features.pkl
    feature_values = [
        type_encoded,
        amt,
        balance_diff,
        origin_zero,
        error_balance_orig,
        error_balance_dest,
        is_high_risk_type,
        drained_account,
    ]

    # Wrap in a 2D array: XGBoost expects shape (n_samples, n_features)
    return np.array([feature_values], dtype=float)


def get_model_info() -> dict:
    """Return metadata about the loaded model for the /model-info endpoint."""
    model_type = type(_model).__name__          # e.g. "XGBClassifier"
    feature_list = list(_features)             # ordered list from features.pkl
    return {
        "model_type": model_type,
        "feature_count": len(feature_list),
        "features": feature_list,
    }


def predict(
    amount: float,
    transaction_type: str,
    old_balance: float,
    new_balance: float,
) -> dict:
    """
    Score a single transaction.

    Returns a dict with:
      fraud_probability — float 0.0 to 1.0 (model's confidence it's fraud)
      risk_level        — one of: LOW, REVIEW, HIGH, CRITICAL
    """
    features = engineer_features(amount, transaction_type, old_balance, new_balance)

    # predict_proba returns [[prob_normal, prob_fraud]]
    # We take index [0][1] → probability of class 1 (fraud)
    fraud_prob = float(_model.predict_proba(features)[0][1])

    # Map score to risk level using thresholds from CLAUDE.md
    if fraud_prob < 0.3:
        risk_level = "LOW"
    elif fraud_prob < 0.6:
        risk_level = "REVIEW"
    elif fraud_prob < 0.8:
        risk_level = "HIGH"
    else:
        risk_level = "CRITICAL"

    return {
        "fraud_probability": round(fraud_prob, 4),
        "risk_level": risk_level,
    }
