"""Migration metadata and execution modes for approved BeBetter objects."""

from functools import partial
from logging.config import fileConfig
from typing import Any

from alembic import context

from app.core.base import Base
import app.models  # noqa: F401 -- register models without Settings or Engine

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name, disable_existing_loggers=False)

target_metadata = Base.metadata
APPROVED_TABLES = frozenset(
    {"users", "collections", "scan_sessions", "known_words", "vocabularies"}
)


def is_public_schema(schema: str | None, default_schema: str) -> bool:
    """Resolve reflected default-schema names without admitting other schemas."""
    return schema == "public" or (schema is None and default_schema == "public")


def include_name(
    name: str | None,
    type_: str,
    parent_names: dict[str, str | None],
    *,
    default_schema: str = "public",
) -> bool:
    """Limit reflection before Alembic inspects unrelated database objects."""
    if type_ == "schema":
        return is_public_schema(name, default_schema)
    if type_ == "table":
        return name in APPROVED_TABLES and is_public_schema(
            parent_names.get("schema_name"), default_schema
        )
    return True


def include_object(
    object_: Any,
    name: str | None,
    type_: str,
    reflected: bool,
    compare_to: Any,
    *,
    default_schema: str = "public",
) -> bool:
    """Also exclude unapproved local metadata and child objects from comparison."""
    table = object_ if type_ == "table" else getattr(object_, "table", None)
    return (
        table is not None
        and table.name in APPROVED_TABLES
        and is_public_schema(table.schema, default_schema)
    )


def migration_options(default_schema: str = "public") -> dict[str, Any]:
    """Share metadata, schema scope and comparisons across execution modes."""
    return {
        "target_metadata": target_metadata,
        "version_table_schema": "public",
        "include_schemas": True,
        "include_name": partial(include_name, default_schema=default_schema),
        "include_object": partial(include_object, default_schema=default_schema),
        "compare_type": True,
        "compare_server_default": True,
    }


def run_migrations_offline() -> None:
    """Emit PostgreSQL SQL without Settings, an Engine, or a database connection."""
    context.configure(
        dialect_name="postgresql",
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        **migration_options(),
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Reuse the Settings-backed Engine only for separately authorized execution."""
    try:
        # This lazy import validates centralized Settings and creates the Engine.
        # No URL is copied into ConfigParser, command arguments, or log messages.
        from app.core.database import engine

        try:
            with engine.connect() as connection:
                context.configure(
                    connection=connection,
                    **migration_options(connection.dialect.default_schema_name),
                )
                with context.begin_transaction():
                    context.run_migrations()
        finally:
            engine.dispose()
    except Exception:
        # Driver and Settings errors may contain credentials; suppress their chain.
        raise RuntimeError(
            "Online migration failed. Verify the approved target and configuration "
            "without logging credentials."
        ) from None


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
