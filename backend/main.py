from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv, find_dotenv

load_dotenv(find_dotenv())

from routes.auth import router as auth_router
from routes.info import router as info_router
from routes.score import router as score_router
from routes.transactions import router as transactions_router
from routes.stats import router as stats_router

app = FastAPI(
    title="VaultEye API",
    description="Transaction Behavior Profiling and Risk Detection System",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(info_router)
app.include_router(score_router)
app.include_router(transactions_router)
app.include_router(stats_router)

@app.get("/", summary="Health check")
def health_check():
    return {"status": "ok", "system": "VaultEye API"}
