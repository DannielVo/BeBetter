from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any, Literal
from urllib.parse import urlsplit

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url

BASE_DIR = Path(__file__).resolve().parents[2]
ENV_FILE_PATH = BASE_DIR / ".env"

_PLACEHOLDER_VALUES = frozenset({"USERNAME", "PASSWORD", "HOST", "DATABASE"})
_CLERK_PLACEHOLDER_HOST = "your-instance.clerk.accounts.dev"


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


def validate_database_url(value: SecretStr, field_name: str) -> SecretStr:
    """Validate a URL without returning driver errors or credential-bearing input."""
    raw_url = value.get_secret_value().strip()
    if not raw_url:
        raise ValueError(f"{field_name} must not be empty.")

    try:
        parsed_url = make_url(raw_url)
    except Exception:
        # Never propagate raw URL or driver parse details that may contain credentials.
        raise ValueError(f"{field_name} is not a valid SQLAlchemy URL.") from None

    if parsed_url.drivername != "postgresql+psycopg":
        raise ValueError(f"{field_name} must use the 'postgresql+psycopg' driver.")

    if _is_placeholder(parsed_url.username):
        raise ValueError(f"{field_name} must include a valid database username.")

    if _is_placeholder(parsed_url.password):
        raise ValueError(f"{field_name} must include a valid database password.")

    if _is_placeholder(parsed_url.host):
        raise ValueError(f"{field_name} must include a valid database host.")

    if _is_placeholder(parsed_url.database):
        raise ValueError(f"{field_name} must include a valid database name.")

    if parsed_url.port != 5432:
        raise ValueError(f"{field_name} must use port 5432.")

    if parsed_url.query.get("sslmode") != "require":
        raise ValueError(f"{field_name} must specify 'sslmode=require'.")

    return SecretStr(raw_url)


def _validate_clerk_https_url(
    value: str, field_name: str, *, require_path: bool = False
) -> str:
    """Validate a trusted HTTPS URL for Clerk issuer or JWKS configuration."""
    cleaned = value.strip()
    if not cleaned or any(ch.isspace() for ch in cleaned):
        raise ValueError(f"{field_name} must be a valid HTTPS URL.")

    parsed = urlsplit(cleaned)
    if parsed.scheme.lower() != "https" or not parsed.netloc:
        raise ValueError(f"{field_name} must use HTTPS with a valid host.")

    if parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise ValueError(f"{field_name} must not include credentials, query, or fragment.")

    hostname = (parsed.hostname or "").lower()
    if not hostname or hostname == _CLERK_PLACEHOLDER_HOST or _is_placeholder(hostname):
        raise ValueError(f"{field_name} must not use an unresolved placeholder host.")

    if require_path:
        if not parsed.path or parsed.path == "/":
            raise ValueError(f"{field_name} must include the JWKS path.")
        return cleaned

    if parsed.path not in ("", "/"):
        raise ValueError(f"{field_name} must not include a custom path.")
    return f"https://{parsed.netloc}"


def _validate_origin_list(
    raw_value: Any, field_name: str, *, allow_empty: bool
) -> list[str]:
    """Validate a list of explicit HTTP/HTTPS origin strings without wildcards."""
    if raw_value is None:
        items: list[str] = []
    elif isinstance(raw_value, str):
        items = [part.strip() for part in raw_value.split(",") if part.strip()]
    elif isinstance(raw_value, list):
        items = []
        for entry in raw_value:
            if not isinstance(entry, str):
                raise ValueError(f"{field_name} entries must be strings.")
            cleaned_entry = entry.strip()
            if cleaned_entry:
                items.append(cleaned_entry)
    else:
        raise ValueError(f"{field_name} must be a list of origins.")

    normalized_origins: list[str] = []
    seen: set[str] = set()
    for item in items:
        if "*" in item:
            raise ValueError(f"{field_name} must not contain wildcard origins.")
        parsed = urlsplit(item)
        scheme = parsed.scheme.lower()
        if scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError(f"{field_name} entries must be valid HTTP or HTTPS origins.")
        if (
            parsed.username
            or parsed.password
            or parsed.path not in ("", "/")
            or parsed.query
            or parsed.fragment
        ):
            raise ValueError(
                f"{field_name} entries must contain only scheme, host, and optional port."
            )
        origin = f"{scheme}://{parsed.netloc}"
        if origin not in seen:
            seen.add(origin)
            normalized_origins.append(origin)

    if not allow_empty and not normalized_origins:
        raise ValueError(f"{field_name} must contain at least one origin.")

    return normalized_origins


@dataclass(frozen=True)
class ClerkConfig:
    """Validated Clerk verification configuration."""

    issuer: str
    jwks_url: str
    authorized_parties: tuple[str, ...]
    audience: str | None = None


class Settings(BaseSettings):
    """Centralized backend application settings loaded from environment."""

    APP_NAME: str = "BeBetter"
    APP_ENV: Literal["development", "test", "production"] = "development"
    DATABASE_URL: SecretStr
    TEST_DATABASE_URL: SecretStr | None = None
    DATABASE_EXPECTED_PROJECT_REF: str | None = None
    TEST_DATABASE_EXPECTED_PROJECT_REF: str | None = None

    CLERK_ISSUER: str | None = None
    CLERK_JWKS_URL: str | None = None
    CLERK_AUTHORIZED_PARTIES: list[str] = Field(default_factory=list)
    CLERK_AUDIENCE: str | None = None
    CORS_ALLOWED_ORIGINS: list[str] = Field(
        default_factory=lambda: ["http://localhost:3000"]
    )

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
        return validate_database_url(value, "DATABASE_URL")

    @field_validator("CLERK_ISSUER")
    @classmethod
    def validate_clerk_issuer(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _validate_clerk_https_url(value, "CLERK_ISSUER", require_path=False)

    @field_validator("CLERK_JWKS_URL")
    @classmethod
    def validate_clerk_jwks_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _validate_clerk_https_url(value, "CLERK_JWKS_URL", require_path=True)

    @field_validator("CLERK_AUTHORIZED_PARTIES", mode="before")
    @classmethod
    def validate_clerk_authorized_parties(cls, value: Any) -> list[str]:
        return _validate_origin_list(
            value, "CLERK_AUTHORIZED_PARTIES", allow_empty=True
        )

    @field_validator("CLERK_AUDIENCE")
    @classmethod
    def validate_clerk_audience(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("CLERK_AUDIENCE must not be empty when provided.")
        return cleaned

    @field_validator("CORS_ALLOWED_ORIGINS", mode="before")
    @classmethod
    def validate_cors_allowed_origins(cls, value: Any) -> list[str]:
        return _validate_origin_list(value, "CORS_ALLOWED_ORIGINS", allow_empty=False)

    def require_test_database_url(self) -> SecretStr:
        """Validate test credentials only when explicitly selecting the test target."""
        if self.TEST_DATABASE_URL is None:
            raise ValueError("TEST_DATABASE_URL is required for the test target.")
        return validate_database_url(self.TEST_DATABASE_URL, "TEST_DATABASE_URL")

    def require_clerk_config(self) -> ClerkConfig:
        """Return validated Clerk JWT settings or raise if incomplete."""
        if not self.CLERK_ISSUER:
            raise ValueError("CLERK_ISSUER is required for authentication.")
        if not self.CLERK_JWKS_URL:
            raise ValueError("CLERK_JWKS_URL is required for authentication.")
        if not self.CLERK_AUTHORIZED_PARTIES:
            raise ValueError(
                "CLERK_AUTHORIZED_PARTIES must contain at least one authorized party."
            )
        return ClerkConfig(
            issuer=self.CLERK_ISSUER,
            jwks_url=self.CLERK_JWKS_URL,
            authorized_parties=tuple(self.CLERK_AUTHORIZED_PARTIES),
            audience=self.CLERK_AUDIENCE,
        )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
