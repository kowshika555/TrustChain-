from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ScanRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    url: str = Field(min_length=4, max_length=2048)


class SourceResult(BaseModel):
    status: str
    score: float | None = None
    cached: bool = False
    detail: str
    model_version: str | None = None
    raw_stats: dict[str, Any] | None = None


class ScanReason(BaseModel):
    feature: str
    severity: str
    message: str


class ScanResult(BaseModel):
    id: str
    user_id: str | None = None
    url: str
    hostname: str
    resolved_ip: str | None = None
    verdict: str
    risk_score: float
    is_partial: bool
    missing_sources: list[str]
    sources: dict[str, SourceResult]
    reasons: list[ScanReason]
    features: dict[str, float]
    created_at: datetime


class ScanHistoryPage(BaseModel):
    items: list[ScanResult]
    total: int
    page: int
    page_size: int
    total_pages: int
