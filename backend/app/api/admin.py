import re
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_db
from app.core.deps import require_roles, serialize_user_doc
from app.models.auth import (
    OrganizationCreateRequest,
    OrganizationPublic,
    OrganizationStatusUpdateRequest,
    OrgStatus,
    Role,
    RoleUpdateRequest,
    UserPublic,
)

router = APIRouter(
    prefix="/admin",
    tags=["admin"],
    dependencies=[Depends(require_roles(Role.SUPER_ADMIN))],
)


def _slugify(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower().strip()).strip("-")
    return slug or str(uuid4())[:8]


@router.get("/users", response_model=list[UserPublic])
async def list_users(db: Any = Depends(get_db)) -> list[UserPublic]:
    orgs_cursor = db["organizations"].find({})
    orgs = await orgs_cursor.to_list(length=500)
    org_names = {org["id"]: org["name"] for org in orgs}

    users_cursor = db["users"].find({})
    users = await users_cursor.to_list(length=500)
    return [
        UserPublic(**serialize_user_doc(u, org_name=org_names.get(u.get("org_id"))))
        for u in users
    ]


@router.get("/organizations", response_model=list[OrganizationPublic])
async def list_organizations(db: Any = Depends(get_db)) -> list[OrganizationPublic]:
    cursor = db["organizations"].find({})
    orgs = await cursor.to_list(length=500)
    return [OrganizationPublic(**org) for org in orgs]


@router.post(
    "/organizations",
    response_model=OrganizationPublic,
    status_code=status.HTTP_201_CREATED,
)
async def create_organization(
    payload: OrganizationCreateRequest,
    db: Any = Depends(get_db),
) -> OrganizationPublic:
    """Create an approved organization (Super Admin only). Optionally promotes an existing user as owner."""
    slug = _slugify(payload.name)
    existing = await db["organizations"].find_one({"slug": slug})
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An organization with this name already exists.",
        )

    now = datetime.now(timezone.utc)
    org_doc: dict[str, Any] = {
        "id": str(uuid4()),
        "name": payload.name.strip(),
        "slug": slug,
        "domain": payload.domain.strip().lower() if payload.domain else None,
        "status": OrgStatus.APPROVED.value,
        "created_at": now,
        "updated_at": now,
    }
    await db["organizations"].insert_one(org_doc)

    if payload.owner_email:
        owner_email = payload.owner_email.lower().strip()
        owner = await db["users"].find_one({"email": owner_email})
        if owner is not None:
            await db["users"].update_one(
                {"id": owner["id"]},
                {
                    "$set": {
                        "role": Role.ORGANIZATION.value,
                        "org_id": org_doc["id"],
                        "updated_at": now,
                    }
                },
            )

    return OrganizationPublic(**org_doc)


@router.patch("/organizations/{org_id}/status", response_model=OrganizationPublic)
async def update_organization_status(
    org_id: str,
    payload: OrganizationStatusUpdateRequest,
    db: Any = Depends(get_db),
) -> OrganizationPublic:
    org = await db["organizations"].find_one({"id": org_id})
    if org is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organization not found.",
        )
    now = datetime.now(timezone.utc)
    await db["organizations"].update_one(
        {"id": org_id},
        {"$set": {"status": payload.status.value, "updated_at": now}},
    )
    updated = await db["organizations"].find_one({"id": org_id})
    return OrganizationPublic(**updated)


@router.patch("/users/{user_id}/role", response_model=UserPublic)
async def update_user_role(
    user_id: str,
    payload: RoleUpdateRequest,
    db: Any = Depends(get_db),
) -> UserPublic:
    user = await db["users"].find_one({"id": user_id})
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    org_name = None
    org_id = payload.org_id
    if payload.role == Role.ORGANIZATION:
        if not org_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="org_id is required when assigning the organization role.",
            )
        org = await db["organizations"].find_one({"id": org_id})
        if org is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Target organization not found.",
            )
        org_name = org["name"]
    elif org_id:
        org = await db["organizations"].find_one({"id": org_id})
        org_name = org["name"] if org else None

    now = datetime.now(timezone.utc)
    await db["users"].update_one(
        {"id": user_id},
        {"$set": {"role": payload.role.value, "org_id": org_id, "updated_at": now}},
    )
    updated = await db["users"].find_one({"id": user_id})
    return UserPublic(**serialize_user_doc(updated, org_name=org_name))
