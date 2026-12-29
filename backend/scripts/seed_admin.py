"""Idempotent seed script to create the initial super_admin user from .env.

Usage:
    cd backend
    python -m scripts.seed_admin
"""

import asyncio
import sys
from datetime import datetime, timezone
from uuid import uuid4

from app.core.config import get_settings
from app.core.database import close_mongo_connection, connect_to_mongo, get_db
from app.core.security import hash_password
from app.models.auth import Role, UserPreferences


async def seed_super_admin(db=None, *, name: str | None = None, email: str | None = None, password: str | None = None) -> str:
    settings = get_settings()
    admin_name = (name if name is not None else settings.seed_admin_name).strip()
    admin_email = (email if email is not None else settings.seed_admin_email).strip().lower()
    admin_password = password if password is not None else settings.seed_admin_password

    if not admin_email or not admin_password:
        raise ValueError(
            "SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set in .env before running the seed script."
        )
    if len(admin_password) < 8:
        raise ValueError("SEED_ADMIN_PASSWORD must be at least 8 characters long.")

    manage_conn = db is None
    if manage_conn:
        await connect_to_mongo()
        db = await get_db()

    try:
        existing = await db["users"].find_one({"email": admin_email})
        if existing is not None:
            if existing.get("role") != Role.SUPER_ADMIN.value:
                await db["users"].update_one(
                    {"id": existing["id"]},
                    {
                        "$set": {
                            "role": Role.SUPER_ADMIN.value,
                            "updated_at": datetime.now(timezone.utc),
                        }
                    },
                )
                return f"Promoted existing user '{admin_email}' to super_admin."
            return f"Super admin '{admin_email}' already exists. No changes made."

        now = datetime.now(timezone.utc)
        await db["users"].insert_one(
            {
                "id": str(uuid4()),
                "name": admin_name or "TrustChain Super Admin",
                "email": admin_email,
                "password_hash": hash_password(admin_password),
                "role": Role.SUPER_ADMIN.value,
                "org_id": None,
                "wallet_address": None,
                "is_active": True,
                "preferences": UserPreferences().model_dump(),
                "created_at": now,
                "updated_at": now,
            }
        )
        return f"Created super_admin user '{admin_email}'."
    finally:
        if manage_conn:
            await close_mongo_connection()


async def _main() -> int:
    try:
        message = await seed_super_admin()
        print(message)
        return 0
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(asyncio.run(_main()))
