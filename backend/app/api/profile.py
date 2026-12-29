from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_db
from app.core.deps import get_current_user, serialize_user_doc
from app.core.security import hash_password, verify_password
from app.models.auth import (
    PasswordChangeRequest,
    ProfileUpdateRequest,
    UserPublic,
    WalletUpdateRequest,
)

router = APIRouter(prefix="/profile", tags=["profile"])


@router.patch("", response_model=UserPublic)
async def update_profile(
    payload: ProfileUpdateRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Any = Depends(get_db),
) -> UserPublic:
    updates: dict[str, Any] = {"updated_at": datetime.now(timezone.utc)}
    if payload.name is not None:
        updates["name"] = payload.name
    if payload.preferences is not None:
        updates["preferences"] = payload.preferences.model_dump()

    await db["users"].update_one({"id": current_user["id"]}, {"$set": updates})
    updated = await db["users"].find_one({"id": current_user["id"]})
    org_name = None
    if updated and updated.get("org_id"):
        org = await db["organizations"].find_one({"id": updated["org_id"]})
        org_name = org["name"] if org else None
    return UserPublic(**serialize_user_doc(updated, org_name=org_name))


@router.post("/password")
async def change_password(
    payload: PasswordChangeRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Any = Depends(get_db),
) -> dict[str, str]:
    if not verify_password(payload.current_password, current_user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    await db["users"].update_one(
        {"id": current_user["id"]},
        {
            "$set": {
                "password_hash": hash_password(payload.new_password),
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )
    return {"message": "Password updated successfully."}


@router.put("/wallet", response_model=UserPublic)
async def link_wallet(
    payload: WalletUpdateRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Any = Depends(get_db),
) -> UserPublic:
    await db["users"].update_one(
        {"id": current_user["id"]},
        {
            "$set": {
                "wallet_address": payload.wallet_address,
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )
    updated = await db["users"].find_one({"id": current_user["id"]})
    org_name = None
    if updated and updated.get("org_id"):
        org = await db["organizations"].find_one({"id": updated["org_id"]})
        org_name = org["name"] if org else None
    return UserPublic(**serialize_user_doc(updated, org_name=org_name))


@router.delete("/wallet", response_model=UserPublic)
async def unlink_wallet(
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Any = Depends(get_db),
) -> UserPublic:
    await db["users"].update_one(
        {"id": current_user["id"]},
        {"$set": {"wallet_address": None, "updated_at": datetime.now(timezone.utc)}},
    )
    updated = await db["users"].find_one({"id": current_user["id"]})
    org_name = None
    if updated and updated.get("org_id"):
        org = await db["organizations"].find_one({"id": updated["org_id"]})
        org_name = org["name"] if org else None
    return UserPublic(**serialize_user_doc(updated, org_name=org_name))
