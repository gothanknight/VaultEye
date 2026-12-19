from fastapi import APIRouter, Depends
from models.transaction import TransactionRecord
from middleware.auth import get_current_user
from db import get_conn
from typing import List

router = APIRouter()


@router.get(
    "/transactions",
    response_model=List[TransactionRecord],
    summary="Fetch last 10 scored transactions",
)
def get_transactions(user=Depends(get_current_user)):
    """
    Return the 10 most recently scored transactions from the local PostgreSQL DB.

    Sorted by created_at descending — newest row first.
    Limit 10 — we only show the last 10 in the prototype.
    """
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        "SELECT * FROM transactions ORDER BY created_at DESC LIMIT 10"
    )
    rows = cur.fetchall()
    cur.close()
    conn.close()
    return [dict(row) for row in rows]
