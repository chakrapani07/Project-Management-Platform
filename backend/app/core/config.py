# backend\app\core\config.py
import logging
import sys
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore", case_sensitive=False
    )

    app_name: str = "Project Management API"
    app_version: str = "1.0.0"
    environment: Literal["development", "testing", "production"] = "development"
    log_level: str = "INFO"

    database_url: str
    db_pool_size: int = 10
    db_max_overflow: int = 20

    secret_key: str = Field(min_length=16)
    jwt_algorithm: Literal["HS256", "HS384", "HS512"] = "HS256"
    access_token_expire_minutes: int = Field(default=30, gt=0)
    max_session_minutes: int = Field(default=12 * 60, gt=0)
    bcrypt_rounds: int = Field(default=12, ge=4, le=15)

    cors_allowed_origins: str = "http://localhost:5173"
    policy_file: Path = BASE_DIR / "policies.json"

    @field_validator("database_url")
    @classmethod
    def _use_psycopg3_driver(cls, v: str) -> str:
        if v.startswith("postgres://"):
            v = "postgresql://" + v[len("postgres://"):]
        if v.startswith("postgresql://"):
            v = "postgresql+psycopg://" + v[len("postgresql://"):]
        return v

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.cors_allowed_origins.split(",") if o.strip()]

    @model_validator(mode="after")
    def _validate_production_secret(self) -> "Settings":
        if self.environment == "production" and (
            len(self.secret_key) < 32 or self.secret_key.lower().startswith(("change-me", "dev-only"))
        ):
            raise ValueError("SECRET_KEY must be a strong random value (>= 32 chars) in production")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()


def configure_logging(level: str = "INFO") -> None:
    logging.basicConfig(
        level=level.upper(),
        format="%(asctime)s %(levelname)-8s [%(name)s] %(message)s",
        stream=sys.stdout,
        force=True,
    )