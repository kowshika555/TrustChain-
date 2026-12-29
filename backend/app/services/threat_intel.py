"""Cached VirusTotal v3 and AbuseIPDB v2 threat intelligence clients."""

from __future__ import annotations

import base64
from datetime import datetime, timedelta, timezone
from typing import Any

import httpx

from app.core.config import get_settings


def _vt_url_id(url: str) -> str:
    return base64.urlsafe_b64encode(url.encode("utf-8")).decode("ascii").rstrip("=")


async def _get_cached(db: Any, cache_key: str) -> dict[str, Any] | None:
    doc = await db["threat_cache"].find_one({"cache_key": cache_key})
    if not doc:
        return None
    expires_at = doc.get("expires_at")
    if isinstance(expires_at, datetime):
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at <= datetime.now(timezone.utc):
            return None
    return doc.get("payload")


async def _set_cached(db: Any, cache_key: str, payload: dict[str, Any], ttl_seconds: int) -> None:
    now = datetime.now(timezone.utc)
    await db["threat_cache"].update_one(
        {"cache_key": cache_key},
        {
            "$set": {
                "cache_key": cache_key,
                "payload": payload,
                "cached_at": now,
                "expires_at": now + timedelta(seconds=ttl_seconds),
            }
        },
        upsert=True,
    )


async def check_virustotal(url: str, db: Any, *, http_client: httpx.AsyncClient | None = None) -> dict[str, Any]:
    settings = get_settings()
    if not settings.virustotal_api_key:
        return {
            "status": "unconfigured",
            "score": None,
            "cached": False,
            "detail": "VIRUSTOTAL_API_KEY is not configured in .env.",
            "raw_stats": None,
        }

    url_id = _vt_url_id(url)
    cache_key = f"vt:url:{url_id}"
    cached = await _get_cached(db, cache_key)
    if cached is not None:
        return {**cached, "cached": True, "status": "cached"}

    headers = {"x-apikey": settings.virustotal_api_key}
    endpoint = f"https://www.virustotal.com/api/v3/urls/{url_id}"
    close_client = http_client is None
    client = http_client or httpx.AsyncClient(timeout=10.0)
    try:
        res = await client.get(endpoint, headers=headers)
        if res.status_code == 429:
            return {
                "status": "rate_limited",
                "score": None,
                "cached": False,
                "detail": "VirusTotal rate limit reached. Result marked partial.",
                "raw_stats": None,
            }
        if res.status_code == 404:
            payload = {
                "status": "ok",
                "score": 0.0,
                "cached": False,
                "detail": "URL not yet indexed in VirusTotal.",
                "raw_stats": {"malicious": 0, "suspicious": 0, "harmless": 0, "undetected": 0},
            }
            await _set_cached(db, cache_key, payload, settings.threat_cache_ttl_seconds)
            return payload
        if res.status_code != 200:
            return {
                "status": "error",
                "score": None,
                "cached": False,
                "detail": f"VirusTotal returned HTTP {res.status_code}.",
                "raw_stats": None,
            }

        stats = res.json().get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
        malicious = int(stats.get("malicious", 0))
        suspicious = int(stats.get("suspicious", 0))
        total = max(
            malicious + suspicious + int(stats.get("harmless", 0)) + int(stats.get("undetected", 0)),
            1,
        )
        # Weight malicious strongly, suspicious moderately
        score = min(100.0, round(((malicious * 1.0 + suspicious * 0.5) / total) * 100.0 * 3.0, 2))
        if malicious >= 2:
            score = max(score, 75.0)
        elif malicious == 1 or suspicious >= 2:
            score = max(score, 45.0)

        payload = {
            "status": "ok",
            "score": score,
            "cached": False,
            "detail": f"VirusTotal engines: {malicious} malicious, {suspicious} suspicious (out of {total}).",
            "raw_stats": stats,
        }
        await _set_cached(db, cache_key, payload, settings.threat_cache_ttl_seconds)
        return payload
    except httpx.HTTPError:
        return {
            "status": "error",
            "score": None,
            "cached": False,
            "detail": "Failed to reach VirusTotal API.",
            "raw_stats": None,
        }
    finally:
        if close_client:
            await client.aclose()


async def check_abuseipdb(ip_address: str | None, db: Any, *, http_client: httpx.AsyncClient | None = None) -> dict[str, Any]:
    settings = get_settings()
    if not settings.abuseipdb_api_key:
        return {
            "status": "unconfigured",
            "score": None,
            "cached": False,
            "detail": "ABUSEIPDB_API_KEY is not configured in .env.",
            "raw_stats": None,
        }
    if not ip_address:
        return {
            "status": "skipped",
            "score": None,
            "cached": False,
            "detail": "Hostname could not be resolved to a public IPv4/IPv6 address.",
            "raw_stats": None,
        }

    cache_key = f"abuseipdb:ip:{ip_address}"
    cached = await _get_cached(db, cache_key)
    if cached is not None:
        return {**cached, "cached": True, "status": "cached"}

    headers = {"Key": settings.abuseipdb_api_key, "Accept": "application/json"}
    params = {"ipAddress": ip_address, "maxAgeInDays": "90"}
    close_client = http_client is None
    client = http_client or httpx.AsyncClient(timeout=10.0)
    try:
        res = await client.get("https://api.abuseipdb.com/api/v2/check", headers=headers, params=params)
        if res.status_code == 429:
            return {
                "status": "rate_limited",
                "score": None,
                "cached": False,
                "detail": "AbuseIPDB rate limit reached. Result marked partial.",
                "raw_stats": None,
            }
        if res.status_code != 200:
            return {
                "status": "error",
                "score": None,
                "cached": False,
                "detail": f"AbuseIPDB returned HTTP {res.status_code}.",
                "raw_stats": None,
            }

        data = res.json().get("data", {})
        confidence = float(data.get("abuseConfidenceScore", 0.0))
        reports = int(data.get("totalReports", 0))
        country = data.get("countryCode")
        payload = {
            "status": "ok",
            "score": round(confidence, 2),
            "cached": False,
            "detail": f"AbuseIPDB confidence: {confidence:.0f}% ({reports} reports{f', {country}' if country else ''}).",
            "raw_stats": {
                "abuse_confidence_score": confidence,
                "total_reports": reports,
                "country_code": country,
                "isp": data.get("isp"),
            },
        }
        await _set_cached(db, cache_key, payload, settings.threat_cache_ttl_seconds)
        return payload
    except httpx.HTTPError:
        return {
            "status": "error",
            "score": None,
            "cached": False,
            "detail": "Failed to reach AbuseIPDB API.",
            "raw_stats": None,
        }
    finally:
        if close_client:
            await client.aclose()
