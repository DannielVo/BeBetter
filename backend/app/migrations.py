"""Controlled CLI and programmatic online migrations; offline SQL stays in Alembic."""

import argparse
from collections.abc import Sequence
from pathlib import Path

from alembic import command
from alembic.config import Config
from alembic.script import ScriptDirectory

from app.core.config import Settings, get_settings
from app.core.database_engine import create_db_engine
from app.core.database_safety import (
    DatabaseSafetyError,
    _controlled_online_migration,
    ensure_no_active_migration,
    resolve_database_target,
    validate_target_operation,
)

ALEMBIC_CONFIG = Path(__file__).resolve().parents[1] / "alembic.ini"


def run_migration(
    target: str,
    operation: str,
    revision: str,
    *,
    settings: Settings | None = None,
) -> None:
    """Validate first, then dispatch exactly one supported Alembic operation."""
    validate_target_operation(target, operation)
    ensure_no_active_migration()
    if operation not in ("upgrade", "downgrade"):
        raise DatabaseSafetyError("Only upgrade and downgrade are supported migrations.")
    if (
        not isinstance(revision, str)
        or not revision
        or revision.strip() != revision
        or any(character in revision for character in ":,+-@ \t\r\n")
    ):
        raise DatabaseSafetyError("An unambiguous absolute migration revision is required.")
    try:
        config = Config(str(ALEMBIC_CONFIG))
        # Resolve aliases/unknown revisions with the public graph API before any Engine.
        ScriptDirectory.from_config(config).get_revision(revision)
        selected = resolve_database_target(
            settings if settings is not None else get_settings(), target, operation
        )
        engine = create_db_engine(selected.url.get_secret_value())
        try:
            with engine.connect() as connection:
                with _controlled_online_migration(config, connection, selected, operation):
                    if operation == "upgrade":
                        command.upgrade(config, revision)
                    else:
                        command.downgrade(config, revision)
        finally:
            engine.dispose()
    except DatabaseSafetyError:
        raise
    except Exception:
        raise DatabaseSafetyError(
            "Migration failed. Verify the approved target and configuration "
            "without logging credentials."
        ) from None


class _SafeParser(argparse.ArgumentParser):
    def error(self, message: str) -> None:
        # argparse's default errors repeat user-supplied values, possibly credentials.
        raise DatabaseSafetyError(
            "Invalid arguments. Use --target app|test upgrade|downgrade REVISION."
        ) from None


class _TargetOnce(argparse.Action):
    def __call__(self, parser, namespace, values, option_string=None):
        if namespace.target is not None:
            raise DatabaseSafetyError("Duplicate database target arguments are not allowed.")
        namespace.target = values


def main(argv: Sequence[str] | None = None) -> int:
    """Parse a fixed command grammar; never infer operations from Alembic internals."""
    parser = _SafeParser(allow_abbrev=False)
    parser.add_argument("--target", required=True, choices=("app", "test"), action=_TargetOnce)
    parser.add_argument("operation", choices=("upgrade", "downgrade"))
    parser.add_argument("revision")
    try:
        args = parser.parse_args(argv)
        run_migration(args.target, args.operation, args.revision)
    except DatabaseSafetyError as exc:
        parser.exit(2, f"Error: {exc}\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
