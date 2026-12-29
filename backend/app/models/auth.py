import re
from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

WALLET_ADDRESS_RE = re.compile(r"^0x[a-fA-F0-9]{40}$")


class Role(str, Enum):
    USER = "user"
    ORGANIZATION = "organization"
    SUPER_ADMIN = "super_admin"


class OrgStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    SUSPENDED = "suspended"


class NotificationPreferences(BaseModel):
    email_alerts: bool = True
    report_updates: bool = True
    critical_threats_only: bool = False


class UserPreferences(BaseModel):
    reduced_motion: bool = False
    notifications: NotificationPreferences = Field(default_factory=NotificationPreferences)


class RegisterRequest(BaseModel):
    """Public registration schema. Extra fields (including role) are strictly forbidden."""

    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def clean_name(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Name must be at least 2 characters.")
        return cleaned


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserPublic(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: Role
    org_id: str | None = None
    org_name: str | None = None
    wallet_address: str | None = None
    is_active: bool = True
    preferences: UserPreferences = Field(default_factory=UserPreferences)
    created_at: datetime
    updated_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserPublic


class RefreshRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    refresh_token: str = Field(min_length=16, max_length=256)


class LogoutRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    refresh_token: str | None = None


class ProfileUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=2, max_length=100)
    preferences: UserPreferences | None = None

    @field_validator("name")
    @classmethod
    def clean_name(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Name must be at least 2 characters.")
        return cleaned


class PasswordChangeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class WalletUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    wallet_address: str

    @field_validator("wallet_address")
    @classmethod
    def validate_wallet(cls, v: str) -> str:
        cleaned = v.strip()
        if not WALLET_ADDRESS_RE.match(cleaned):
            raise ValueError("Wallet address must be a valid 0x-prefixed 40-hex-character Ethereum address.")
        return cleaned


class OrganizationCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=2, max_length=120)
    domain: str | None = Field(default=None, max_length=120)
    owner_email: EmailStr | None = None


class OrganizationPublic(BaseModel):
    id: str
    name: str
    slug: str
    domain: str | None = None
    status: OrgStatus
    created_at: datetime
    updated_at: datetime


class RoleUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: Role
    org_id: str | None = None


class OrganizationStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: OrgStatus
