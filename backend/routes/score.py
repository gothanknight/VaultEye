from fastapi import APIRouter, Depends
from models.transaction import TransactionInput, ScoreResult
from middleware.auth import get_current_user
from ml.predict import predict
from db import get_conn

router = APIRouter()


@router.post(
    "/score-transaction",
    response_model=ScoreResult,
    summary="Score a transaction for fraud risk",
)
def score_transaction(
    body: TransactionInput,
    user=Depends(get_current_user),
):
    """
    Score a single transaction using the XGBoost fraud detection model.

    Steps:
      1. Receive raw transaction fields (amount, type, balances)
      2. Run feature engineering + XGBoost prediction
      3. Save result to the local transactions table
      4. Return fraud_probability, risk_level, and the new row's ID
    """

    # --- Step 1: Score the transaction ---
    result = predict(
        amount=body.amount,
        transaction_type=body.type,
        old_balance=body.old_balance,
        new_balance=body.new_balance,
    )

    # --- Step 2: Save to PostgreSQL ---
    transaction_id = None
    try:
        conn = get_conn()
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO transactions (amount, type, old_balance, new_balance, fraud_probability, risk_level)
            VALUES (%s, %s, %s, %s, %s, %s)
            RETURNING id
            """,
            (
                body.amount,
                body.type.upper(),
                body.old_balance,
                body.new_balance,
                result["fraud_probability"],
                result["risk_level"],
            ),
        )
        row = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        transaction_id = str(row["id"]) if row else None
    except Exception as exc:
        print(f"[ERROR] Failed to save transaction: {exc}")

    # --- Step 3: Return result ---
    return ScoreResult(
        fraud_probability=result["fraud_probability"],
        risk_level=result["risk_level"],
        transaction_id=transaction_id,
    )
