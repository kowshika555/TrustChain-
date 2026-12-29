from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_db
from app.core.deps import get_current_user, serialize_user_doc
from app.core.rate_limit import enforce_auth_rate_limit
from app.core.security import (
    create_access_token,
    generate_refresh_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.models.auth import (
    LoginRequest,
    LogoutRequest,
    RefreshRequest,
    RegisterRequest,
    Role,
    TokenResponse,
    UserPreferences,
    UserPublic,
)

router = APIRouter(prefix="/auth", tags=["auth"])


async def _get_org_name(db: Any, org_id: str | None) -> str | None:
    if not org_id:
        return None
    org = await db["organizations"].find_one({"id": org_id})
    return org["name"] if org else None


async def _issue_token_pair(db: Any, user: dict[str, Any]) -> TokenResponse:
    access_token, expires_in, _ = create_access_token(
        subject=user["id"],
        role=user["role"],
        email=user["email"],
        org_id=user.get("org_id"),
    )
    raw_refresh, refresh_hash, expires_at = generate_refresh_token()
    await db["refresh_tokens"].insert_one(
        {
            "id": str(uuid4()),
            "user_id": user["id"],
            "token_hash": refresh_hash,
            "expires_at": expires_at,
            "revoked": False,
            "created_at": datetime.now(timezone.utc),
        }
    )
    org_name = await _get_org_name(db, user.get("org_id"))
    return TokenResponse(
        access_token=access_token,
        refresh_token=raw_refresh,
        expires_in=expires_in,
        user=UserPublic(**serialize_user_doc(user, org_name=org_name)),
    )


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(enforce_auth_rate_limit("register"))],
)
async def register(payload: RegisterRequest, db: Any = Depends(get_db)) -> TokenResponse:
    """Public registration. Strictly creates standard 'user' accounts only."""
    email_normalized = payload.email.lower().strip()
    existing = await db["users"].find_one({"email": email_normalized})
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    now = datetime.now(timezone.utc)
    user_doc: dict[str, Any] = {
        "id": str(uuid4()),
        "name": payload.name,
        "email": email_normalized,
        "password_hash": hash_password(payload.password),
        "role": Role.USER.value,  # Always normal user on public registration
        "org_id": None,
        "wallet_address": None,
        "is_active": True,
        "preferences": UserPreferences().model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    await db["users"].insert_one(user_doc)
    return await _issue_token_pair(db, user_doc)


@router.post(
    "/login",
    response_model=TokenResponse,
    dependencies=[Depends(enforce_auth_rate_limit("login"))],
)
async def login(payload: LoginRequest, db: Any = Depends(get_db)) -> TokenResponse:
    email_normalized = payload.email.lower().strip()
    user = await db["users"].find_one({"email": email_normalized})
    if user is None or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated.",
        )
    return await _issue_token_pair(db, user)


@router.post(
    "/refresh",
    response_model=TokenResponse,
    dependencies=[Depends(enforce_auth_rate_limit("refresh"))],
)
async def refresh_tokens(payload: RefreshRequest, db: Any = Depends(get_db)) -> TokenResponse:
    """Rotate a valid refresh token and return a new access + refresh token pair."""
    token_hash = hash_token(payload.refresh_token)
    stored = await db["refresh_tokens"].find_one({"token_hash": token_hash})
    if stored is None or stored.get("revoked", False):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or revoked refresh token.",
        )

    expires_at = stored["expires_at"]
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= datetime.now(timezone.utc):
        await db["refresh_tokens"].update_one(
            {"id": stored["id"]}, {"$set": {"revoked": True}}
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token expired. Please sign in again.",
        )

    user = await db["users"].find_one({"id": stored["user_id"]})
    if user is None or not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found or deactivated.",
        )

    # Rotate: revoke the old refresh token before issuing the new pair
    await db["refresh_tokens"].update_one(
        {"id": stored["id"]},
        {"$set": {"revoked": True, "revoked_at": datetime.now(timezone.utc)}},
    )
    return await _issue_token_pair(db, user)


@router.get("/me", response_model=UserPublic)
async def get_me(
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Any = Depends(get_db),
) -> UserPublic:
    org_name = await _get_org_name(db, current_user.get("org_id"))
    return UserPublic(**serialize_user_doc(current_user, org_name=org_name))


@router.post("/logout")
async def logout(
    payload: LogoutRequest | None = None,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Any = Depends(get_db),
) -> dict[str, str]:
    """Revoke the current access token (via jti blocklist) and the provided refresh token."""
    jti = current_user.get("_token_jti")
    if jti:
        existing = await db["revoked_tokens"].find_one({"jti": jti})
        if existing is None:
            await db["revoked_tokens"].insert_one(
                {
                    "jti": jti,
                    "user_id": current_user["id"],
                    "revoked_at": datetime.now(timezone.utc),
                    "exp": current_user.get("_token_exp"),
                }
            )

    if payload and payload.refresh_token:
        refresh_hash = hash_token(payload.refresh_token)
        await db["refresh_tokens"].update_one(
            {"token_hash": refresh_hash, "user_id": current_user["id"]},
            {"$set": {"revoked": True, "revoked_at": datetime.now(timezone.utc)}},
        )

    return {"message": "Signed out and tokens revoked."}
