from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ROOT_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    api_v1_prefix: str = "/api/v1"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    mongodb_uri: str = "mongodb://localhost:27017"
    mongodb_db_name: str = "trustchain"

    jwt_secret_key: str = "dev-only-change-me-in-env-at-least-32-chars"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 30
    jwt_refresh_token_expire_days: int = 7

    auth_rate_limit_max_attempts: int = 10
    auth_rate_limit_window_seconds: int = 60
    scan_rate_limit_max_attempts: int = 30
    scan_rate_limit_window_seconds: int = 60

    seed_admin_name: str = "TrustChain Super Admin"
    seed_admin_email: str = ""
    seed_admin_password: str = ""

    # Future phases (reported as unconfigured when blank)
    virustotal_api_key: str = ""
    abuseipdb_api_key: str = ""
    threat_cache_ttl_seconds: int = 86400
    sepolia_rpc_url: str = ""
    trustchain_contract_address: str = ""
    deployer_private_key: str = ""

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
