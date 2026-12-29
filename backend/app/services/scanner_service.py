"""Composite URL scanning orchestrator.

Rule: If VirusTotal or AbuseIPDB fails, is rate limited, is unconfigured, or is
skipped, the scan is marked `is_partial = True` and is NEVER labeled `safe` by
default.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from app.services.ml_service import predict_url
from app.services.threat_intel import check_abuseipdb, check_virustotal
from app.services.url_validator import ValidatedURL, validate_and_resolve_url

COMPLETE_STATUSES = {"ok", "cached"}


def _compute_verdict(
    *,
    ml_result: dict[str, Any],
    vt_result: dict[str, Any],
    abuse_result: dict[str, Any],
) -> tuple[str, float, bool, list[str]]:
    missing_sources: list[str] = []
    if ml_result["status"] not in COMPLETE_STATUSES:
        missing_sources.append("ml_model")
    if vt_result["status"] not in COMPLETE_STATUSES:
        missing_sources.append("virustotal")
    if abuse_result["status"] not in COMPLETE_STATUSES:
        missing_sources.append("abuseipdb")

    is_partial = len(missing_sources) > 0

    weighted_sum = 0.0
    total_weight = 0.0
    if ml_result["score"] is not None:
        weighted_sum += ml_result["score"] * 0.45
        total_weight += 0.45
    if vt_result["score"] is not None:
        weighted_sum += vt_result["score"] * 0.40
        total_weight += 0.40
    if abuse_result["score"] is not None:
        weighted_sum += abuse_result["score"] * 0.15
        total_weight += 0.15

    risk_score = round(weighted_sum / total_weight, 2) if total_weight > 0 else 0.0

    # High-confidence threat escalates immediately even on partial results
    if (
        (vt_result["score"] is not None and vt_result["score"] >= 70)
        or (abuse_result["score"] is not None and abuse_result["score"] >= 80)
        or (ml_result["score"] is not None and ml_result["score"] >= 80)
        or risk_score >= 65
    ):
        return "malicious", max(risk_score, 65.0), is_partial, missing_sources

    if (
        (vt_result["score"] is not None and vt_result["score"] >= 35)
        or (abuse_result["score"] is not None and abuse_result["score"] >= 40)
        or (ml_result["score"] is not None and ml_result["score"] >= 50)
        or risk_score >= 35
    ):
        return "suspicious", max(risk_score, 35.0), is_partial, missing_sources

    # NEVER mark an incomplete scan as Safe by default!
    if is_partial:
        return "partial", risk_score, True, missing_sources

    return "safe", risk_score, False, []


async def run_url_scan(
    raw_url: str,
    db: Any,
    *,
    user_id: str | None = None,
    resolve_dns: bool = True,
) -> dict[str, Any]:
    validated: ValidatedURL = validate_and_resolve_url(raw_url, resolve_dns=resolve_dns)

    ml_result = predict_url(validated.normalized_url)
    vt_result = await check_virustotal(validated.normalized_url, db)
    abuse_result = await check_abuseipdb(validated.resolved_ip, db)

    verdict, risk_score, is_partial, missing_sources = _compute_verdict(
        ml_result=ml_result,
        vt_result=vt_result,
        abuse_result=abuse_result,
    )

    reasons: list[dict[str, str]] = list(ml_result.get("reasons", []))
    if vt_result["score"] is not None and vt_result["score"] >= 35:
        reasons.append({"feature": "virustotal", "severity": "high", "message": vt_result["detail"]})
    if abuse_result["score"] is not None and abuse_result["score"] >= 40:
        reasons.append({"feature": "abuseipdb", "severity": "high", "message": abuse_result["detail"]})
    if is_partial:
        reasons.append(
            {
                "feature": "partial_coverage",
                "severity": "medium",
                "message": (
                    f"Partial scan: unavailable sources ({', '.join(missing_sources)}). "
                    "Incomplete scans are never labeled Safe by default."
                ),
            }
        )

    now = datetime.now(timezone.utc)
    scan_doc: dict[str, Any] = {
        "id": str(uuid4()),
        "user_id": user_id,
        "url": validated.normalized_url,
        "hostname": validated.hostname,
        "resolved_ip": validated.resolved_ip,
        "verdict": verdict,
        "risk_score": risk_score,
        "is_partial": is_partial,
        "missing_sources": missing_sources,
        "sources": {
            "ml_model": {
                "status": ml_result["status"],
                "score": ml_result["score"],
                "cached": False,
                "detail": ml_result["detail"],
                "model_version": ml_result.get("model_version"),
            },
            "virustotal": vt_result,
            "abuseipdb": abuse_result,
        },
        "reasons": reasons,
        "features": ml_result.get("features", {}),
        "created_at": now,
    }

    await db["scans"].insert_one(scan_doc)
    return scan_doc
