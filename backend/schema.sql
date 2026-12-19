-- VaultEye local PostgreSQL schema
-- Run once against your local DB:
--   psql -U postgres -d vaulteye_local -f backend/schema.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    email           TEXT        UNIQUE NOT NULL,
    hashed_password TEXT        NOT NULL,
    created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS transactions (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    amount              FLOAT       NOT NULL,
    type                TEXT        NOT NULL,
    old_balance         FLOAT       NOT NULL,
    new_balance         FLOAT       NOT NULL,
    fraud_probability   FLOAT       NOT NULL,
    risk_level          TEXT        NOT NULL,
    created_at          TIMESTAMPTZ DEFAULT now()
);
