import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from app.core.database import get_db
from app.core.rate_limit import rate_limiter
from app.main import create_app
from scripts.seed_admin import seed_super_admin
from tests.in_memory_db import InMemoryDatabase

ADMIN_EMAIL = "root@example.com"
ADMIN_PASSWORD = "StrongAdminPassword!123"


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
async def test_health_reports_unconfigured_future_services(client: AsyncClient):
    res = await client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["services"]["mongodb"] == "configured"
    assert body["services"]["ml_model"] in {"configured", "unconfigured"}
    assert body["services"]["sepolia_rpc"] == "unconfigured"


@pytest.mark.asyncio
async def test_public_registration_creates_normal_user_and_hashes_password(
    client: AsyncClient, fake_db: InMemoryDatabase
):
    res = await client.post(
        "/api/v1/auth/register",
        json={
            "name": "Alice Analyst",
            "email": "alice@example.com",
            "password": "SafePassword123!",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["user"]["role"] == "user"
    assert data["user"]["email"] == "alice@example.com"
    assert data["access_token"]

    stored = await fake_db["users"].find_one({"email": "alice@example.com"})
    assert stored is not None
    assert stored["password_hash"] != "SafePassword123!"
    assert stored["password_hash"].startswith("$2")


@pytest.mark.asyncio
async def test_public_registration_rejects_role_tampering(client: AsyncClient):
    for attempted_role in ("super_admin", "organization"):
        res = await client.post(
            "/api/v1/auth/register",
            json={
                "name": "Eve Attacker",
                "email": f"eve-{attempted_role}@example.com",
                "password": "SafePassword123!",
                "role": attempted_role,
            },
        )
        assert res.status_code == 422


@pytest.mark.asyncio
async def test_unauthenticated_requests_denied(client: AsyncClient):
    for path in (
        "/api/v1/auth/me",
        "/api/v1/organization/overview",
        "/api/v1/organization/members",
        "/api/v1/admin/users",
        "/api/v1/admin/organizations",
    ):
        res = await client.get(path)
        assert res.status_code == 401, f"Expected 401 for {path}, got {res.status_code}"


@pytest.mark.asyncio
async def test_normal_user_cannot_access_organization_or_admin_routes(client: AsyncClient):
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "name": "Bob User",
            "email": "bob@example.com",
            "password": "UserPassword123!",
        },
    )
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Allowed on /me
    me = await client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["role"] == "user"

    # Forbidden on organization & admin routes
    assert (await client.get("/api/v1/organization/overview", headers=headers)).status_code == 403
    assert (await client.get("/api/v1/organization/members", headers=headers)).status_code == 403
    assert (await client.get("/api/v1/admin/users", headers=headers)).status_code == 403
    assert (await client.get("/api/v1/admin/organizations", headers=headers)).status_code == 403
    assert (
        await client.post(
            "/api/v1/admin/organizations",
            json={"name": "Rogue Org"},
            headers=headers,
        )
    ).status_code == 403


@pytest.mark.asyncio
async def test_seed_admin_creates_org_and_enforces_org_vs_admin_boundaries(
    client: AsyncClient, fake_db: InMemoryDatabase
):
    # Seed super_admin (idempotent)
    msg1 = await seed_super_admin(
        fake_db, name="Root Admin", email=ADMIN_EMAIL, password=ADMIN_PASSWORD
    )
    assert "Created super_admin" in msg1
    msg2 = await seed_super_admin(
        fake_db, name="Root Admin", email=ADMIN_EMAIL, password=ADMIN_PASSWORD
    )
    assert "already exists" in msg2

    # Register a normal user who will be promoted to organization owner
    await client.post(
        "/api/v1/auth/register",
        json={
            "name": "Org Lead",
            "email": "orglead@example.com",
            "password": "OrgPassword123!",
        },
    )

    # Admin login
    admin_login = await client.post(
        "/api/v1/auth/login",
        json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
    )
    assert admin_login.status_code == 200
    admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

    # Admin creates organization and promotes Org Lead
    org_res = await client.post(
        "/api/v1/admin/organizations",
        json={
            "name": "Acme Cyber Defense",
            "domain": "example.com",
            "owner_email": "orglead@example.com",
        },
        headers=admin_headers,
    )
    assert org_res.status_code == 201
    org_id = org_res.json()["id"]

    # Org Lead logs in with updated role
    org_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "orglead@example.com", "password": "OrgPassword123!"},
    )
    assert org_login.status_code == 200
    assert org_login.json()["user"]["role"] == "organization"
    assert org_login.json()["user"]["org_id"] == org_id
    org_headers = {"Authorization": f"Bearer {org_login.json()['access_token']}"}

    # Organization can access org routes
    overview = await client.get("/api/v1/organization/overview", headers=org_headers)
    assert overview.status_code == 200
    assert overview.json()["organization"]["name"] == "Acme Cyber Defense"
    members = await client.get("/api/v1/organization/members", headers=org_headers)
    assert members.status_code == 200
    assert len(members.json()) == 1

    # Organization CANNOT access admin routes
    assert (await client.get("/api/v1/admin/users", headers=org_headers)).status_code == 403
    assert (await client.get("/api/v1/admin/organizations", headers=org_headers)).status_code == 403


@pytest.mark.asyncio
async def test_profile_password_and_wallet_updates(client: AsyncClient):
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "name": "Carol Tester",
            "email": "carol@example.com",
            "password": "OldPassword123!",
        },
    )
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    # Update profile + preferences
    patch = await client.patch(
        "/api/v1/profile",
        json={
            "name": "Carol Security",
            "preferences": {
                "reduced_motion": True,
                "notifications": {
                    "email_alerts": False,
                    "report_updates": True,
                    "critical_threats_only": True,
                },
            },
        },
        headers=headers,
    )
    assert patch.status_code == 200
    assert patch.json()["name"] == "Carol Security"
    assert patch.json()["preferences"]["reduced_motion"] is True

    # Invalid wallet rejected
    bad_wallet = await client.put(
        "/api/v1/profile/wallet",
        json={"wallet_address": "not-an-address"},
        headers=headers,
    )
    assert bad_wallet.status_code == 422

    # Valid wallet linked & unlinked
    valid_addr = "0x1234567890abcdef1234567890abcdef12345678"
    ok_wallet = await client.put(
        "/api/v1/profile/wallet",
        json={"wallet_address": valid_addr},
        headers=headers,
    )
    assert ok_wallet.status_code == 200
    assert ok_wallet.json()["wallet_address"] == valid_addr
    del_wallet = await client.delete("/api/v1/profile/wallet", headers=headers)
    assert del_wallet.status_code == 200
    assert del_wallet.json()["wallet_address"] is None

    # Change password
    pw = await client.post(
        "/api/v1/profile/password",
        json={"current_password": "OldPassword123!", "new_password": "NewPassword456!"},
        headers=headers,
    )
    assert pw.status_code == 200

    # Old password fails, new password succeeds
    old_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "carol@example.com", "password": "OldPassword123!"},
    )
    assert old_login.status_code == 401
    new_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "carol@example.com", "password": "NewPassword456!"},
    )
    assert new_login.status_code == 200


@pytest.mark.asyncio
async def test_login_rate_limit(client: AsyncClient):
    for _ in range(10):
        res = await client.post(
            "/api/v1/auth/login",
            json={"email": "nobody@example.com", "password": "wrong"},
        )
        assert res.status_code == 401

    limited = await client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@example.com", "password": "wrong"},
    )
    assert limited.status_code == 429
