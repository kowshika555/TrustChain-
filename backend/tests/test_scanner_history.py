from unittest.mock import patch

import httpx
import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from app.core.config import get_settings
from app.core.database import get_db
from app.core.rate_limit import rate_limiter
from app.main import create_app
from app.services.scanner_service import _compute_verdict
from app.services.threat_intel import check_abuseipdb, check_virustotal
from app.services.url_validator import UnsafeURLError, validate_and_resolve_url
from tests.in_memory_db import InMemoryDatabase


@pytest.fixture
def fake_db() -> InMemoryDatabase:
    return InMemoryDatabase()


@pytest_asyncio.fixture
async def client(fake_db: InMemoryDatabase):
    rate_limiter.reset()
    app = create_app(use_lifespan=False)

    async def _override_get_db():
        return fake_db

    app.dependency_overrides[get_db] = _override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()
    rate_limiter.reset()


@pytest.mark.asyncio
async def test_refresh_token_rotation_and_logout_revocation(client: AsyncClient):
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "name": "Token Tester",
            "email": "tokens@example.com",
            "password": "TokenPassword123!",
        },
    )
    assert reg.status_code == 201
    access1 = reg.json()["access_token"]
    refresh1 = reg.json()["refresh_token"]

    # Refresh rotates token pair
    ref = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh1})
    assert ref.status_code == 200
    access2 = ref.json()["access_token"]
    refresh2 = ref.json()["refresh_token"]
    assert access2 != access1
    assert refresh2 != refresh1

    # Reusing rotated refresh token fails
    reuse = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh1})
    assert reuse.status_code == 401

    # Logout revokes BOTH access2 (via jti blocklist) and refresh2
    logout = await client.post(
        "/api/v1/auth/logout",
        json={"refresh_token": refresh2},
        headers={"Authorization": f"Bearer {access2}"},
    )
    assert logout.status_code == 200

    # Access token is now genuinely rejected
    me_after = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {access2}"},
    )
    assert me_after.status_code == 401

    # Refresh token is now genuinely rejected
    ref_after = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh2})
    assert ref_after.status_code == 401


@pytest.mark.parametrize(
    "blocked_url",
    [
        "http://localhost/admin",
        "http://127.0.0.1:8000/api/v1/health",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.0.0.5/internal",
        "http://192.168.1.10/",
        "http://172.16.0.1/",
        "http://[::1]/",
        "http://metadata/",
        "file:///etc/passwd",
        "ftp://example.com/file",
        "javascript:alert(1)",
    ],
)
def test_ssrf_blocks_internal_and_non_http_urls(blocked_url: str):
    with pytest.raises(UnsafeURLError):
        validate_and_resolve_url(blocked_url, resolve_dns=False)


def test_partial_scan_is_never_marked_safe():
    # ML says 0% risk, VT and AbuseIPDB failed/unconfigured -> MUST be partial, NOT safe
    verdict, _, is_partial, missing = _compute_verdict(
        ml_result={"status": "ok", "score": 5.0},
        vt_result={"status": "unconfigured", "score": None},
        abuse_result={"status": "error", "score": None},
    )
    assert is_partial is True
    assert verdict == "partial"
    assert set(missing) == {"virustotal", "abuseipdb"}

    # All 3 sources live/cached with low scores -> safe
    verdict_ok, _, is_partial_ok, missing_ok = _compute_verdict(
        ml_result={"status": "ok", "score": 5.0},
        vt_result={"status": "cached", "score": 0.0},
        abuse_result={"status": "ok", "score": 0.0},
    )
    assert is_partial_ok is False
    assert verdict_ok == "safe"
    assert missing_ok == []

    # Partial scan with high ML risk escalates to malicious while keeping is_partial=True
    verdict_mal, _, is_partial_mal, _ = _compute_verdict(
        ml_result={"status": "ok", "score": 92.0},
        vt_result={"status": "rate_limited", "score": None},
        abuse_result={"status": "unconfigured", "score": None},
    )
    assert is_partial_mal is True
    assert verdict_mal == "malicious"


@pytest.mark.asyncio
async def test_threat_intel_caches_responses(fake_db: InMemoryDatabase):
    calls = {"vt": 0, "abuse": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        if "virustotal.com" in str(request.url):
            calls["vt"] += 1
            return httpx.Response(
                200,
                json={
                    "data": {
                        "attributes": {
                            "last_analysis_stats": {
                                "malicious": 0,
                                "suspicious": 0,
                                "harmless": 70,
                                "undetected": 5,
                            }
                        }
                    }
                },
            )
        calls["abuse"] += 1
        return httpx.Response(
            200,
            json={
                "data": {
                    "abuseConfidenceScore": 12,
                    "totalReports": 2,
                    "countryCode": "US",
                    "isp": "Example ISP",
                }
            },
        )

    transport = httpx.MockTransport(handler)
    settings = get_settings()
    with patch.object(settings, "virustotal_api_key", "test-vt-key"), patch.object(
        settings, "abuseipdb_api_key", "test-abuse-key"
    ):
        async with httpx.AsyncClient(transport=transport) as mock_http:
            vt1 = await check_virustotal("https://example.org", fake_db, http_client=mock_http)
            vt2 = await check_virustotal("https://example.org", fake_db, http_client=mock_http)
            ab1 = await check_abuseipdb("93.184.216.34", fake_db, http_client=mock_http)
            ab2 = await check_abuseipdb("93.184.216.34", fake_db, http_client=mock_http)

    assert vt1["status"] == "ok" and vt1["cached"] is False
    assert vt2["status"] == "cached" and vt2["cached"] is True
    assert ab1["status"] == "ok" and ab1["cached"] is False
    assert ab2["status"] == "cached" and ab2["cached"] is True
    assert calls["vt"] == 1
    assert calls["abuse"] == 1


@pytest.mark.asyncio
async def test_scan_endpoint_ssrf_and_history_isolation(client: AsyncClient):
    # SSRF rejected with 400
    bad = await client.post("/api/v1/scanner/scan", json={"url": "http://127.0.0.1/secret"})
    assert bad.status_code == 400

    # Register two users
    u1 = await client.post(
        "/api/v1/auth/register",
        json={"name": "User One", "email": "u1@example.com", "password": "Password123!"},
    )
    u2 = await client.post(
        "/api/v1/auth/register",
        json={"name": "User Two", "email": "u2@example.com", "password": "Password123!"},
    )
    h1 = {"Authorization": f"Bearer {u1.json()['access_token']}"}
    h2 = {"Authorization": f"Bearer {u2.json()['access_token']}"}

    # Scan two URLs as User One (with DNS resolution mocked to public IP)
    with patch("app.services.url_validator.socket.getaddrinfo") as mock_dns:
        mock_dns.return_value = [(2, 1, 6, "", ("93.184.216.34", 443))]
        s1 = await client.post(
            "/api/v1/scanner/scan",
            json={"url": "https://example.org/docs"},
            headers=h1,
        )
        s2 = await client.post(
            "/api/v1/scanner/scan",
            json={"url": "http://paypal-login-verify-account.example.net/signin"},
            headers=h1,
        )

    assert s1.status_code == 200
    assert s2.status_code == 200
    assert s1.json()["is_partial"] is True
    assert s1.json()["verdict"] != "safe"  # VT & AbuseIPDB are unconfigured in tests

    # History search & pagination for User One
    hist = await client.get("/api/v1/history?search=example.org&page=1&page_size=10", headers=h1)
    assert hist.status_code == 200
    assert hist.json()["total"] == 1
    assert hist.json()["items"][0]["id"] == s1.json()["id"]

    # User Two CANNOT view User One's scan
    forbidden = await client.get(f"/api/v1/history/{s1.json()['id']}", headers=h2)
    assert forbidden.status_code == 403
