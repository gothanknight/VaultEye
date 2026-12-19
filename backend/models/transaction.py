from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class TransactionInput(BaseModel):
    """
    What the React frontend sends to POST /score-transaction.
    These are the raw transaction details from the analyst's form.

    Field(...) means the field is required — no default value.
    The description strings appear in the auto-generated API docs at /docs.
    """

    amount: float = Field(..., gt=0, description="Transaction amount in currency units")
    type: str = Field(
        ...,
        description="Transaction type: PAYMENT, TRANSFER, CASH_OUT, DEBIT, or CASH_IN",
    )
    old_balance: float = Field(
        ..., ge=0, description="Sender's account balance BEFORE the transaction"
    )
    new_balance: float = Field(
        ..., ge=0, description="Sender's account balance AFTER the transaction"
    )


class ScoreResult(BaseModel):
    """
    What POST /score-transaction returns to the frontend.

    fraud_probability: the model's confidence (0.0 = definitely normal, 1.0 = definitely fraud)
    risk_level:        human-readable label derived from the probability threshold
    transaction_id:    the UUID assigned by Supabase after saving the row
    """

    fraud_probability: float
    risk_level: str
    transaction_id: Optional[str] = None     # filled in after Supabase INSERT


class TransactionRecord(BaseModel):
    """
    A single row from the Supabase transactions table.
    Used by GET /transactions to return history to the dashboard.

    Optional fields because created_at is added by the database automatically
    and id is a UUID generated server-side — neither comes from the user.
    """

    id: Optional[str] = None
    amount: float
    type: str
    old_balance: float
    new_balance: float
    fraud_probability: float
    risk_level: str
    created_at: Optional[datetime] = None


class StatsResult(BaseModel):
    """
    Dashboard summary counts returned by GET /stats.
    These power the 4 cards at the top of the dashboard.

    total_today: all transactions scored today
    critical:    count with risk_level = CRITICAL
    high:        count with risk_level = HIGH
    review:      count with risk_level = REVIEW
    low:         count with risk_level = LOW
    """

    total_today: int
    critical: int
    high: int
    review: int
    low: int
