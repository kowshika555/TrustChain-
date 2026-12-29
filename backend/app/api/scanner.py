from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.config import get_settings
from app.core.database import get_db
from app.core.deps import get_optional_user
from app.core.rate_limit import rate_limiter
from app.models.scanner import ScanRequest, ScanResult
from app.services.scanner_service import run_url_scan
from app.services.url_validator import UnsafeURLError

router = APIRouter(prefix="/scanner", tags=["scanner"])


async def _enforce_scan_rate_limit(request: Request) -> None:
    settings = get_settings()
    client_ip = request.client.host if request.client else "unknown"
    rate_limiter.check(
        key=f"scan:{client_ip}",
        max_attempts=settings.scan_rate_limit_max_attempts,
        window_seconds=settings.scan_rate_limit_window_seconds,
    )


@router.post(
    "/scan",
    response_model=ScanResult,
    dependencies=[Depends(_enforce_scan_rate_limit)],
)
async def scan_url(
    payload: ScanRequest,
    current_user: dict[str, Any] | None = Depends(get_optional_user),
    db: Any = Depends(get_db),
) -> ScanResult:
    try:
        result = await run_url_scan(
            payload.url,
            db,
            user_id=current_user["id"] if current_user else None,
        )
        return ScanResult(**result)
    except UnsafeURLError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )
