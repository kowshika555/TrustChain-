import math
import re
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.auth import Role
from app.models.scanner import ScanHistoryPage, ScanResult

router = APIRouter(prefix="/history", tags=["history"])


@router.get("", response_model=ScanHistoryPage)
async def list_scan_history(
    search: str | None = Query(default=None, max_length=200),
    verdict: Literal["safe", "suspicious", "malicious", "partial"] | None = Query(default=None),
    sort_by: Literal["created_at", "risk_score"] = Query(default="created_at"),
    sort_dir: Literal["asc", "desc"] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Any = Depends(get_db),
) -> ScanHistoryPage:
    query: dict[str, Any] = {}
    # Non-admins strictly see only their own scan history
    if current_user.get("role") != Role.SUPER_ADMIN.value:
        query["user_id"] = current_user["id"]

    if verdict:
        query["verdict"] = verdict

    if search and search.strip():
        escaped = re.escape(search.strip())
        query["$or"] = [
            {"url": {"$regex": escaped, "$options": "i"}},
            {"hostname": {"$regex": escaped, "$options": "i"}},
        ]

    total = await db["scans"].count_documents(query)
    direction = -1 if sort_dir == "desc" else 1
    skip = (page - 1) * page_size
    docs = (
        await db["scans"]
        .find(query)
        .sort(sort_by, direction)
        .skip(skip)
        .limit(page_size)
        .to_list(length=page_size)
    )
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
    return ScanHistoryPage(
        items=[ScanResult(**d) for d in docs],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/{scan_id}", response_model=ScanResult)
async def get_scan_detail(
    scan_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Any = Depends(get_db),
) -> ScanResult:
    doc = await db["scans"].find_one({"id": scan_id})
    if doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan record not found.",
        )
    if (
        current_user.get("role") != Role.SUPER_ADMIN.value
        and doc.get("user_id") != current_user["id"]
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view this scan.",
        )
    return ScanResult(**doc)
