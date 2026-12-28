from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url

BASE_DIR = Path(__file__).resolve().parents[2]
ENV_FILE_PATH = BASE_DIR / ".env"

_PLACEHOLDER_VALUES = frozenset({"USERNAME", "PASSWORD", "HOST", "DATABASE"})


def _is_placeholder(value: str | None) -> bool:
    """Return True if a URL component is missing or an unresolved placeholder."""
    if not value or not value.strip():
        return True
    normalized = value.strip()
    if normalized in _PLACEHOLDER_VALUES:
        return True
    if (normalized.startswith("<") and normalized.endswith(">")) or (
        normalized.startswith("[") and normalized.endswith("]")
    ):
        return True
    return False


class Settings(BaseSettings):
    """Centralized backend application settings loaded from environment."""

    APP_NAME: str = "BeBetter"
    APP_ENV: Literal["development", "test", "production"] = "development"
    DATABASE_URL: SecretStr

    model_config = SettingsConfigDict(
        env_file=ENV_FILE_PATH,
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
        hide_input_in_errors=True,
    )

    @field_validator("APP_NAME")
    @classmethod
    def validate_app_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("APP_NAME must not be empty.")
        return cleaned

    @field_validator("DATABASE_URL")
    @classmethod
    def validate_database_url(cls, value: SecretStr) -> SecretStr:
        raw_url = value.get_secret_value().strip()
        if not raw_url:
            raise ValueError("DATABASE_URL must not be empty.")

        try:
            parsed_url = make_url(raw_url)
        except Exception as exc:
            # Never propagate raw URL or driver parse details that may contain credentials.
            raise ValueError("DATABASE_URL is not a valid SQLAlchemy URL.") from exc

        if parsed_url.drivername != "postgresql+psycopg":
            raise ValueError("DATABASE_URL must use the 'postgresql+psycopg' driver.")

        if _is_placeholder(parsed_url.username):
            raise ValueError("DATABASE_URL must include a valid database username.")

        if _is_placeholder(parsed_url.password):
            raise ValueError("DATABASE_URL must include a valid database password.")

        if _is_placeholder(parsed_url.host):
            raise ValueError("DATABASE_URL must include a valid database host.")

        if _is_placeholder(parsed_url.database):
            raise ValueError("DATABASE_URL must include a valid database name.")

        if parsed_url.port != 5432:
            raise ValueError("DATABASE_URL must use port 5432.")

        if parsed_url.query.get("sslmode") != "require":
            raise ValueError("DATABASE_URL must specify 'sslmode=require'.")

        return SecretStr(raw_url)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
