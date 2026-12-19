You are creating a comprehensive verification and testing suite for the VaultEye fraud detection system.

## Context
- User has migrated from Supabase to local PostgreSQL
- Database: vaulteye_local (should have tables created by init_db.py)
- FastAPI backend is running
- React frontend is running
- XGBoost model is loaded
- Need to verify: Database tables, Backend API, Frontend UI, Model predictions

## Your Task
Create a complete verification suite with multiple steps.

## FILE 1: verify_database.py
Purpose: Check if PostgreSQL tables are created and contain data
Content:
- Connect to vaulteye_local database
- Check if tables exist (transactions, users, etc.)
- Count rows in each table
- Show sample data from transactions table
- Verify fraud vs legitimate transaction distribution
- Print results in a clear format
Usage: python verify_database.py
Expected output: ✓ Connected to vaulteye_local successfully
✓ Table 'transactions' exists (100 rows)
Legitimate transactions: 50
Fraudulent transactions: 50
✓ Table 'users' exists (X rows)
✓ Sample transaction data:
[shows first 5 rows]