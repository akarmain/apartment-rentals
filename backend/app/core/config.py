from functools import lru_cache
from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parents[3]
ENV_FILE = ROOT_DIR / ".env"


class Settings(BaseSettings):
    app_name: str = "Kopeika Apartments API"
    app_env: str = "local"
    api_prefix: str = "/api"

    database_url: str = "postgresql+asyncpg://kopeika:kopeika@localhost:5432/kopeika"
    backend_cors_origins: str = "http://localhost:3000"

    s3_endpoint_url: str | None = None
    s3_region: str = "ru-central1"
    s3_bucket_name: str = "kopeika-listings"
    s3_access_key_id: str | None = None
    s3_secret_access_key: SecretStr | None = None
    s3_public_base_url: str | None = None
    s3_ca_bundle: str | None = None

    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.backend_cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
