import os
import psycopg2
from psycopg2.extras import RealDictCursor

DATABASE_URL = os.getenv("DATABASE_URL")


def get_conn():
    """Open and return a new database connection (RealDictCursor for dict-style rows)."""
    return psycopg2.connect(DATABASE_URL, cursor_factory=RealDictCursor)
