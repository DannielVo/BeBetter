"""Configuration-level database identity and operation safety; no live checks."""

from collections.abc import Iterator
from contextlib import contextmanager
from contextvars import ContextVar
from dataclasses import dataclass, field
import re
from typing import Literal

from pydantic import SecretStr
from sqlalchemy.engine import Connection, make_url

from app.core.config import Settings, validate_database_url

DatabaseTarget = Literal["app", "test"]
_PROJECT_REF = re.compile(r"[a-z]{20}")
_POOLER_HOST = re.compile(
    r"aws-[0-9]+-[a-z]+(?:-[a-z]+)+-[0-9]+\.pooler\.supabase\.com"
)
_POOLER_USER = re.compile(r"[a-zA-Z_][a-zA-Z0-9_]*\.([a-z]{20})")


class DatabaseSafetyError(ValueError):
    """A deliberately credential-free database safety failure."""


@dataclass(frozen=True)
class ValidatedDatabaseTarget:
    """A selected URL and configuration-level project identity, not live proof."""

    target: DatabaseTarget
    project_ref: str
    url: SecretStr = field(repr=False)


def validate_target_operation(target: str, operation: str) -> None:
    """Reject unsupported operations before reading configuration or creating engines."""
    if target not in ("app", "test"):
        raise DatabaseSafetyError("An explicit app or test database target is required.")
    if operation not in ("upgrade", "downgrade", "integration"):
        raise DatabaseSafetyError("Unsupported database operation.")
    if target == "app" and operation != "upgrade":
        raise DatabaseSafetyError("Application Database permits upgrade operations only.")


def expected_project_ref(value: str | None) -> str:
    """Require an independently supplied canonical Supabase project reference."""
    if not isinstance(value, str) or _PROJECT_REF.fullmatch(value) is None:
        raise DatabaseSafetyError("A valid expected Supabase project reference is required.")
    return value


def session_pooler_project_ref(value: SecretStr) -> str:
    """Read the structured shared-pooler username, rejecting routing overrides."""
    try:
        validated = validate_database_url(value, "Selected database URL")
        url = make_url(validated.get_secret_value())
        username = _POOLER_USER.fullmatch(url.username or "")
        if "@" in (url.host or ""):
            # Never repair an ambiguous URL or reveal the credential-bearing authority.
            raise DatabaseSafetyError(
                "Malformed database URL authority; percent-encode reserved password characters."
            )
        if (
            username is None
            or _POOLER_HOST.fullmatch((url.host or "").lower()) is None
            or re.fullmatch(r"[a-zA-Z_][a-zA-Z0-9_]*", url.database or "") is None
        ):
            raise DatabaseSafetyError("Unsupported Supabase Session Pooler identity.")
        # libpq query arguments can override URL host, user, dbname or service.
        if set(url.query) != {"sslmode"}:
            raise DatabaseSafetyError("Database URL routing overrides are not allowed.")
        return username.group(1)
    except DatabaseSafetyError:
        raise
    except Exception:
        raise DatabaseSafetyError("Invalid Supabase Session Pooler configuration.") from None


def resolve_database_target(
    settings: Settings, target: str, operation: str
) -> ValidatedDatabaseTarget:
    """Validate project separation and select a URL without any database access."""
    validate_target_operation(target, operation)
    app_ref = expected_project_ref(settings.DATABASE_EXPECTED_PROJECT_REF)
    test_ref = expected_project_ref(settings.TEST_DATABASE_EXPECTED_PROJECT_REF)
    if app_ref == test_ref:
        raise DatabaseSafetyError("Application and Test project references must differ.")
    actual_app_ref = session_pooler_project_ref(settings.DATABASE_URL)
    if actual_app_ref != app_ref:
        raise DatabaseSafetyError("Application Database project identity mismatch.")
    if target == "app":
        return ValidatedDatabaseTarget("app", app_ref, settings.DATABASE_URL)
    try:
        test_url = settings.require_test_database_url()
    except ValueError:
        raise DatabaseSafetyError("Valid explicit Test Database configuration is required.") from None
    actual_test_ref = session_pooler_project_ref(test_url)
    if actual_test_ref == actual_app_ref:
        raise DatabaseSafetyError("Application and Test databases must be separate projects.")
    if actual_test_ref != test_ref:
        raise DatabaseSafetyError("Test Database project identity mismatch.")
    return ValidatedDatabaseTarget("test", test_ref, test_url)


def validate_test_database(settings: Settings, target: str) -> ValidatedDatabaseTarget:
    """Reusable precondition for future destructive integration-test setup."""
    if target != "test":
        raise DatabaseSafetyError("Integration testing requires the explicit test target.")
    return resolve_database_target(settings, target, "integration")


@dataclass
class _OnlineMigration:
    config: object
    connection: Connection
    target: ValidatedDatabaseTarget
    operation: str
    used: bool = False


_online_migration: ContextVar[_OnlineMigration | None] = ContextVar(
    "bebetter_online_migration", default=None
)


def ensure_no_active_migration() -> None:
    """Reject nested controlled operations before another Engine can be created."""
    if _online_migration.get() is not None:
        raise DatabaseSafetyError("Nested online migration execution is not supported.")


@contextmanager
def _controlled_online_migration(
    config: object,
    connection: Connection,
    target: ValidatedDatabaseTarget,
    operation: str,
) -> Iterator[None]:
    """Scope one Alembic invocation to the wrapper's already-validated connection."""
    ensure_no_active_migration()
    validate_target_operation(target.target, operation)
    token = _online_migration.set(_OnlineMigration(config, connection, target, operation))
    try:
        yield
    finally:
        _online_migration.reset(token)


def require_controlled_migration(config: object) -> _OnlineMigration:
    """Fail closed for raw CLI/API calls and prevent reuse across configurations."""
    execution = _online_migration.get()
    if execution is None or execution.config is not config or execution.used:
        raise DatabaseSafetyError("Online migrations must use the app.migrations entry point.")
    validate_target_operation(execution.target.target, execution.operation)
    execution.used = True
    return execution
