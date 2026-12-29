from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_db
from app.core.deps import require_roles, serialize_user_doc
from app.models.auth import OrganizationPublic, Role, UserPublic

router = APIRouter(prefix="/organization", tags=["organization"])


@router.get("/overview")
async def organization_overview(
    current_user: dict[str, Any] = Depends(require_roles(Role.ORGANIZATION, Role.SUPER_ADMIN)),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    org_id = current_user.get("org_id")
    if current_user["role"] == Role.SUPER_ADMIN.value and not org_id:
        orgs_count = await db["organizations"].count_documents({})
        return {
            "scope": "all_organizations",
            "organization": None,
            "organizations_count": orgs_count,
            "members_count": None,
        }

    if not org_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is not assigned to an approved organization.",
        )

    org = await db["organizations"].find_one({"id": org_id})
    if not org:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organization not found.",
        )
    members_count = await db["users"].count_documents({"org_id": org_id})
    return {
        "scope": "organization",
        "organization": OrganizationPublic(**org).model_dump(),
        "members_count": members_count,
    }


@router.get("/members", response_model=list[UserPublic])
async def organization_members(
    current_user: dict[str, Any] = Depends(require_roles(Role.ORGANIZATION, Role.SUPER_ADMIN)),
    db: Any = Depends(get_db),
) -> list[UserPublic]:
    org_id = current_user.get("org_id")
    if not org_id:
        if current_user["role"] == Role.SUPER_ADMIN.value:
            return []
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is not assigned to an approved organization.",
        )

    org = await db["organizations"].find_one({"id": org_id})
    org_name = org["name"] if org else None
    cursor = db["users"].find({"org_id": org_id})
    docs = await cursor.to_list(length=200)
    return [UserPublic(**serialize_user_doc(doc, org_name=org_name)) for doc in docs]
