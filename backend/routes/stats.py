from fastapi import APIRouter, Depends
from middleware.auth import get_current_user
from models.transaction import StatsResult
from db import get_conn
from datetime import datetime, timedelta, timezone
from collections import defaultdict

router = APIRouter()


@router.get(
    "/stats",
    response_model=StatsResult,
    summary="Dashboard summary counts for today",
)
def get_stats(user=Depends(get_current_user)):
    """
    Returns counts for the 4 dashboard summary cards filtered to today (UTC midnight onward).
    """
    today_start = datetime.now(timezone.utc).replace(
        hour=0, minute=0, second=0, microsecond=0
    )

    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        "SELECT risk_level FROM transactions WHERE created_at >= %s",
        (today_start,),
    )
    rows = cur.fetchall()
    cur.close()
    conn.close()

    counts = defaultdict(int)
    for row in rows:
        counts[row["risk_level"]] += 1

    return StatsResult(
        total_today=len(rows),
        critical=counts["CRITICAL"],
        high=counts["HIGH"],
        review=counts["REVIEW"],
        low=counts["LOW"],
    )


@router.get(
    "/charts/risk-distribution",
    summary="Risk level counts for donut chart",
)
def get_risk_distribution(user=Depends(get_current_user)):
    """All-time counts per risk level for the donut chart."""
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("SELECT risk_level FROM transactions")
    rows = cur.fetchall()
    cur.close()
    conn.close()

    counts = defaultdict(int)
    for row in rows:
        counts[row["risk_level"]] += 1

    return {
        "CRITICAL": counts["CRITICAL"],
        "HIGH":     counts["HIGH"],
        "REVIEW":   counts["REVIEW"],
        "LOW":      counts["LOW"],
    }


@router.get(
    "/charts/volume",
    summary="Transaction counts for last 7 days bar chart",
)
def get_volume(user=Depends(get_current_user)):
    """Daily transaction counts for the last 7 days."""
    seven_days_ago = (
        datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
        - timedelta(days=6)
    )

    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        "SELECT created_at, risk_level FROM transactions WHERE created_at >= %s",
        (seven_days_ago,),
    )
    rows = cur.fetchall()
    cur.close()
    conn.close()

    daily_counts: dict[str, int] = defaultdict(int)
    daily_risk: dict[str, list] = defaultdict(list)

    for row in rows:
        # created_at is a datetime object from psycopg2
        date_str = row["created_at"].strftime("%Y-%m-%d")
        daily_counts[date_str] += 1
        daily_risk[date_str].append(row["risk_level"])

    today = datetime.now(timezone.utc).date()
    result = []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        date_str = day.isoformat()
        count = daily_counts[date_str]

        risks = daily_risk.get(date_str, [])
        if "CRITICAL" in risks:
            dominant = "CRITICAL"
        elif "HIGH" in risks:
            dominant = "HIGH"
        elif "REVIEW" in risks:
            dominant = "REVIEW"
        elif "LOW" in risks:
            dominant = "LOW"
        else:
            dominant = "LOW"

        result.append({"date": date_str, "count": count, "dominant_risk": dominant})

    return result
