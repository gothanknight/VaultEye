from fastapi import APIRouter
from ml.predict import get_model_info

router = APIRouter()


@router.get("/health", summary="Health check")
def health():
    return {"status": "ok", "system": "VaultEye API"}


@router.get("/model-info", summary="XGBoost model metadata")
def model_info():
    info = get_model_info()
    return {
        "model_type": info["model_type"],
        "feature_count": info["feature_count"],
        "features": info["features"],
    }
