from typing import Any

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from app.core.config import get_settings


class DatabaseManager:
    client: AsyncIOMotorClient | None = None
    db: Any | None = None


db_manager = DatabaseManager()


async def connect_to_mongo() -> None:
    settings = get_settings()
    db_manager.client = AsyncIOMotorClient(
        settings.mongodb_uri,
        serverSelectionTimeoutMS=5000,
    )
    db_manager.db = db_manager.client[settings.mongodb_db_name]
    await ensure_indexes(db_manager.db)


async def ensure_indexes(db: Any) -> None:
    await db["users"].create_index("email", unique=True)
    await db["users"].create_index("role")
    await db["users"].create_index("org_id")
    await db["organizations"].create_index("slug", unique=True)
    await db["organizations"].create_index("status")


async def close_mongo_connection() -> None:
    if db_manager.client is not None:
        db_manager.client.close()
        db_manager.client = None
        db_manager.db = None


async def get_db() -> AsyncIOMotorDatabase:
    if db_manager.db is None:
        raise RuntimeError("Database connection is not initialized.")
    return db_manager.db
