from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_db
from app.core.deps import get_current_user, serialize_user_doc
from app.core.rate_limit import enforce_auth_rate_limit
from app.core.security import create_access_token, hash_password, verify_password
from app.models.auth import (
    LoginRequest,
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

    token, expires_in = create_access_token(
        subject=user_doc["id"],
        role=user_doc["role"],
        email=user_doc["email"],
        org_id=None,
    )
    return TokenResponse(
        access_token=token,
        expires_in=expires_in,
        user=UserPublic(**serialize_user_doc(user_doc)),
    )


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

    token, expires_in = create_access_token(
        subject=user["id"],
        role=user["role"],
        email=user["email"],
        org_id=user.get("org_id"),
    )
    org_name = await _get_org_name(db, user.get("org_id"))
    return TokenResponse(
        access_token=token,
        expires_in=expires_in,
        user=UserPublic(**serialize_user_doc(user, org_name=org_name)),
    )


@router.get("/me", response_model=UserPublic)
async def get_me(
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Any = Depends(get_db),
) -> UserPublic:
    org_name = await _get_org_name(db, current_user.get("org_id"))
    return UserPublic(**serialize_user_doc(current_user, org_name=org_name))


@router.post("/logout")
async def logout(_: dict[str, Any] = Depends(get_current_user)) -> dict[str, str]:
    """Stateless JWT logout confirmation; client discards the bearer token."""
    return {"message": "Signed out."}
