from typing import Any

from fastapi import APIRouter, Depends

from app.core.config import get_settings
from app.core.database import get_db
from app.services.ml_service import is_model_available

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check(db: Any = Depends(get_db)) -> dict[str, Any]:
    settings = get_settings()
    mongo_status = "error"
    try:
        await db.command("ping")
        mongo_status = "configured"
    except Exception:
        mongo_status = "error"

    return {
        "status": "ok" if mongo_status == "configured" else "degraded",
        "services": {
            "mongodb": mongo_status,
            "ml_model": "configured" if is_model_available() else "unconfigured",
            "virustotal": "configured" if settings.virustotal_api_key else "unconfigured",
            "abuseipdb": "configured" if settings.abuseipdb_api_key else "unconfigured",
            "sepolia_rpc": (
                "configured"
                if settings.sepolia_rpc_url and settings.trustchain_contract_address
                else "unconfigured"
            ),
        },
    }
