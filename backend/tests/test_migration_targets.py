"""Controlled migration boundary tests using synthetic URLs and mocked execution."""

from argparse import Namespace
from contextlib import nullcontext
import os
from pathlib import Path
import runpy
import subprocess
import sys
import traceback
from unittest.mock import MagicMock, Mock, patch

import pytest
from alembic import command
from alembic.config import CommandLine, Config

from app import migrations
from app.core.database_safety import (
    DatabaseSafetyError,
    _controlled_online_migration,
    require_controlled_migration,
    resolve_database_target,
)

BACKEND_ROOT = Path(__file__).resolve().parents[1]
ENV_PATH = BACKEND_ROOT / "alembic/env.py"
CONFIG_PATH = BACKEND_ROOT / "alembic.ini"


@pytest.fixture
def boundary(monkeypatch):
    engine = MagicMock()
    connection = engine.connect.return_value.__enter__.return_value
    connection.dialect.default_schema_name = "public"
    factory = Mock(return_value=engine)
    monkeypatch.setattr(migrations, "create_db_engine", factory)
    configure = Mock()
    run_steps = Mock()
    dispatch = Mock()

    def invoke(operation, config, revision):
        dispatch(operation, revision)
        with patch.multiple(
            "alembic.context",
            config=config,
            is_offline_mode=lambda: False,
            configure=configure,
            begin_transaction=nullcontext,
            run_migrations=run_steps,
            create=True,
        ):
            runpy.run_path(str(ENV_PATH))

    monkeypatch.setattr(command, "upgrade", lambda config, rev: invoke("upgrade", config, rev))
    monkeypatch.setattr(command, "downgrade", lambda config, rev: invoke("downgrade", config, rev))
    return engine, connection, factory, configure, run_steps, dispatch


@pytest.mark.parametrize(
    "target, operation, revision",
    [("app", "upgrade", "head"), ("test", "upgrade", "head"),
     ("test", "downgrade", "base")],
)
def test_validated_wrapper_dispatch_and_connection_lifecycle(
    database_settings, boundary, target, operation, revision
):
    settings = database_settings()
    engine, connection, factory, configure, run_steps, dispatch = boundary
    migrations.run_migration(target, operation, revision, settings=settings)
    expected_url = settings.DATABASE_URL if target == "app" else settings.TEST_DATABASE_URL
    factory.assert_called_once_with(expected_url.get_secret_value())
    engine.connect.assert_called_once()
    configure.assert_called_once()
    assert configure.call_args.kwargs["connection"] is connection
    assert configure.call_args.kwargs["version_table_schema"] == "public"
    dispatch.assert_called_once_with(operation, revision)
    run_steps.assert_called_once_with()
    engine.connect.return_value.__exit__.assert_called_once()
    engine.dispose.assert_called_once_with()
    with pytest.raises(DatabaseSafetyError):
        require_controlled_migration(object())


@pytest.mark.parametrize("revision", ["base", "head", "c31f07a4d2b8", "-1", "+1"])
def test_app_downgrade_rejected_before_settings_or_engine(monkeypatch, revision):
    settings = Mock(side_effect=AssertionError("Settings must not be loaded"))
    factory = Mock(side_effect=AssertionError("Engine must not be created"))
    monkeypatch.setattr(migrations, "get_settings", settings)
    monkeypatch.setattr(migrations, "create_db_engine", factory)
    with pytest.raises(DatabaseSafetyError):
        migrations.run_migration("app", "downgrade", revision)
    settings.assert_not_called()
    factory.assert_not_called()


@pytest.mark.parametrize(
    "target, operation",
    [(None, "upgrade"), ("", "upgrade"), ("TEST", "upgrade"),
     ("production", "upgrade"), ("test", "stamp"), ("test", "autogenerate"),
     ("test", "integration"), ("test", "current"), ("app", "integration")],
)
def test_unsupported_or_ambiguous_operation_rejected_before_engine(
    monkeypatch, target, operation
):
    factory = Mock()
    settings = Mock(side_effect=AssertionError("Settings forbidden"))
    monkeypatch.setattr(migrations, "create_db_engine", factory)
    monkeypatch.setattr(migrations, "get_settings", settings)
    with pytest.raises(DatabaseSafetyError):
        migrations.run_migration(target, operation, "head")
    factory.assert_not_called()
    settings.assert_not_called()


@pytest.mark.parametrize("revision", [None, "", "head:base", " head", "head,base", "-1", "+1", "unknown_revision"])
def test_unsupported_revision_fails_before_engine(monkeypatch, database_settings, revision):
    factory = Mock()
    monkeypatch.setattr(migrations, "create_db_engine", factory)
    with pytest.raises(DatabaseSafetyError):
        migrations.run_migration("test", "upgrade", revision, settings=database_settings())
    factory.assert_not_called()


@pytest.mark.parametrize(
    "changes",
    [
        {"TEST_DATABASE_URL": None},
        {"DATABASE_EXPECTED_PROJECT_REF": None},
        {"TEST_DATABASE_EXPECTED_PROJECT_REF": None},
        {"TEST_DATABASE_EXPECTED_PROJECT_REF": "a" * 20},
        {"TEST_DATABASE_EXPECTED_PROJECT_REF": "c" * 20},
    ],
)
def test_invalid_configuration_never_creates_engine_or_connection(
    database_settings, monkeypatch, changes
):
    engine = MagicMock()
    factory = Mock(return_value=engine)
    monkeypatch.setattr(migrations, "create_db_engine", factory)
    with pytest.raises(DatabaseSafetyError):
        migrations.run_migration("test", "upgrade", "head", settings=database_settings(**changes))
    factory.assert_not_called()
    engine.connect.assert_not_called()


@pytest.mark.parametrize("failure", ["engine", "connect", "migration", "dispose"])
def test_errors_are_sanitized_and_resources_released(
    database_settings, boundary, monkeypatch, failure
):
    engine, _, factory, _, run_steps, _ = boundary
    message = "postgresql+psycopg://fake:synthetic_leak@invalid.local/db"
    error = RuntimeError(message)
    if failure == "engine":
        factory.side_effect = error
    elif failure == "connect":
        engine.connect.side_effect = error
    elif failure == "migration":
        run_steps.side_effect = error
    else:
        engine.dispose.side_effect = error
    with pytest.raises(DatabaseSafetyError) as caught:
        migrations.run_migration("test", "upgrade", "head", settings=database_settings())
    formatted = "".join(traceback.format_exception(caught.value))
    assert "synthetic_leak" not in formatted
    assert message not in formatted
    if failure == "engine":
        engine.connect.assert_not_called()
        engine.dispose.assert_not_called()
    else:
        engine.dispose.assert_called_once_with()
    if failure in ("migration", "dispose"):
        engine.connect.return_value.__exit__.assert_called_once()
    with pytest.raises(DatabaseSafetyError):
        require_controlled_migration(object())


def test_settings_validation_failure_cannot_create_engine(monkeypatch):
    factory = Mock()
    monkeypatch.setattr(migrations, "create_db_engine", factory)
    monkeypatch.setattr(
        migrations, "get_settings",
        Mock(side_effect=ValueError("synthetic_private_password")),
    )
    with pytest.raises(DatabaseSafetyError) as caught:
        migrations.run_migration("test", "upgrade", "head")
    assert "synthetic_private_password" not in "".join(traceback.format_exception(caught.value))
    factory.assert_not_called()


@pytest.mark.parametrize("target", [None, "app", "test"])
@pytest.mark.parametrize("operation", ["upgrade", "downgrade", "stamp"])
def test_direct_programmatic_alembic_rejected_without_settings_or_engine(
    monkeypatch, target, operation
):
    factory = Mock(side_effect=AssertionError("Engine forbidden"))
    settings = Mock(side_effect=AssertionError("Settings forbidden"))
    monkeypatch.setattr("app.core.database_engine.create_db_engine", factory)
    monkeypatch.setattr("app.core.config.get_settings", settings)
    config = Config(
        str(CONFIG_PATH),
        cmd_opts=Namespace(x=[] if target is None else ["target=" + target]),
        attributes={"operation": "upgrade", "target": "test"},
    )
    revision = "head" if operation != "downgrade" else "base"
    with pytest.raises(DatabaseSafetyError):
        getattr(command, operation)(config, revision)
    settings.assert_not_called()
    factory.assert_not_called()


@pytest.mark.parametrize(
    "arguments",
    [
        ["upgrade", "head"],
        ["-x", "target=test", "upgrade", "head"],
        ["-x", "target=app", "downgrade", "base"],
        ["-x", "target=test", "-x", "target=app", "upgrade", "head"],
    ],
)
def test_direct_online_alembic_cli_rejected_before_engine(monkeypatch, arguments):
    factory = Mock(side_effect=AssertionError("Engine forbidden"))
    monkeypatch.setattr("app.core.database_engine.create_db_engine", factory)
    with pytest.raises(DatabaseSafetyError):
        CommandLine().main(["-c", str(CONFIG_PATH), *arguments])
    factory.assert_not_called()


@pytest.mark.parametrize(
    "arguments",
    [
        ["upgrade", "head"],
        ["--target", "TEST", "upgrade", "head"],
        ["--target", "test", "--target", "app", "upgrade", "head"],
        ["--target=test", "--target=test", "upgrade", "head"],
        ["--tar", "test", "upgrade", "head"],
        ["--target", "test", "stamp", "head"],
        ["--target", "test", "upgrade", "head", "--unknown"],
    ],
)
def test_controlled_cli_rejects_missing_invalid_duplicate_or_ambiguous_arguments(
    monkeypatch, arguments
):
    run = Mock()
    monkeypatch.setattr(migrations, "run_migration", run)
    with pytest.raises(SystemExit) as error:
        migrations.main(arguments)
    assert error.value.code == 2
    run.assert_not_called()


def test_cli_argument_errors_do_not_repeat_potential_credentials(monkeypatch, capsys):
    run = Mock()
    monkeypatch.setattr(migrations, "run_migration", run)
    secret = "postgresql://fake:synthetic_password@invalid/db"
    with pytest.raises(SystemExit) as caught:
        migrations.main(["--target", secret, "upgrade", "head"])
    assert secret not in "".join(traceback.format_exception(caught.value))
    assert secret not in capsys.readouterr().err
    run.assert_not_called()


@pytest.mark.parametrize(
    "target, operation, revision",
    [("app", "upgrade", "head"), ("test", "upgrade", "head"),
     ("test", "downgrade", "base")],
)
def test_controlled_cli_delegates_to_same_programmatic_entry(
    monkeypatch, target, operation, revision
):
    run = Mock()
    monkeypatch.setattr(migrations, "run_migration", run)
    assert migrations.main(["--target", target, operation, revision]) == 0
    run.assert_called_once_with(target, operation, revision)


def test_execution_context_is_config_bound_one_use_and_rejects_nested_engines(
    database_settings, monkeypatch
):
    selected = resolve_database_target(database_settings(), "test", "upgrade")
    config, other_config = object(), object()
    factory = Mock()
    monkeypatch.setattr(migrations, "create_db_engine", factory)
    with _controlled_online_migration(config, MagicMock(), selected, "upgrade"):
        with pytest.raises(DatabaseSafetyError):
            require_controlled_migration(other_config)
        with pytest.raises(DatabaseSafetyError):
            migrations.run_migration("test", "upgrade", "head")
        assert require_controlled_migration(config).target is selected
        with pytest.raises(DatabaseSafetyError):
            require_controlled_migration(config)
    factory.assert_not_called()


def test_module_cli_test_target_does_not_import_application_engine():
    code = r'''
from contextlib import nullcontext
from pathlib import Path
import runpy
import sys
from unittest.mock import MagicMock, Mock, patch

from app.core.config import Settings

app_ref, test_ref = "a" * 20, "b" * 20

def url(ref):
    return "postgresql+psycopg://postgres." + ref + ":fake@aws-0-us-east-1.pooler.supabase.com:5432/postgres?sslmode=require"

settings = Settings(
    _env_file=None, DATABASE_URL=url(app_ref), TEST_DATABASE_URL=url(test_ref),
    DATABASE_EXPECTED_PROJECT_REF=app_ref, TEST_DATABASE_EXPECTED_PROJECT_REF=test_ref,
)

def guard(event, args):
    if event == "socket.connect":
        raise AssertionError("Network connection forbidden")
    if event == "open" and isinstance(args[0], str) and args[0].lower().endswith(".env"):
        raise AssertionError("Reading .env forbidden")

sys.addaudithook(guard)
engine = MagicMock()
engine.connect.return_value.__enter__.return_value.dialect.default_schema_name = "public"
factory = Mock(return_value=engine)
run_steps = Mock()

def invoke(config, revision):
    with patch.multiple(
        "alembic.context", config=config, is_offline_mode=lambda: False,
        configure=Mock(), begin_transaction=nullcontext, run_migrations=run_steps,
        create=True,
    ):
        runpy.run_path(str(Path("alembic/env.py")))

with (
    patch("app.core.config.get_settings", return_value=settings),
    patch("app.core.database_engine.create_db_engine", factory),
    patch("sqlalchemy.create_engine", side_effect=AssertionError("Real Engine forbidden")),
    patch("alembic.command.upgrade", invoke),
    patch.object(sys, "argv", ["app.migrations", "--target", "test", "upgrade", "head"]),
):
    try:
        runpy.run_module("app.migrations", run_name="__main__")
    except SystemExit as error:
        assert error.code == 0
factory.assert_called_once_with(url(test_ref))
engine.dispose.assert_called_once()
run_steps.assert_called_once()
assert "app.core.database" not in sys.modules
assert "app.main" not in sys.modules
'''
    env = os.environ.copy()
    for name in tuple(env):
        if name.upper() in {
            "DATABASE_URL", "TEST_DATABASE_URL", "DATABASE_EXPECTED_PROJECT_REF",
            "TEST_DATABASE_EXPECTED_PROJECT_REF", "APP_NAME", "APP_ENV",
        }:
            del env[name]
    result = subprocess.run(
        [sys.executable, "-B", "-c", code], cwd=BACKEND_ROOT, env=env,
        capture_output=True, text=True, timeout=30, check=False,
    )
    assert result.returncode == 0, result.stdout + result.stderr


@pytest.mark.parametrize("instance", [0, 1])
def test_ambiguous_url_authority_is_rejected_before_engine_or_connection(
    database_settings, pooler_url, monkeypatch, instance
):
    host = f"aws-{instance}-ap-southeast-1.pooler.supabase.com"
    encoded = pooler_url("b" * 20, host=host, password="synthetic@password")
    malformed = encoded.replace("synthetic%40password", "synthetic@password")
    engine = MagicMock()
    factory = Mock(return_value=engine)
    monkeypatch.setattr(migrations, "create_db_engine", factory)
    with pytest.raises(DatabaseSafetyError, match="percent-encode"):
        migrations.run_migration(
            "test", "upgrade", "head",
            settings=database_settings(TEST_DATABASE_URL=malformed),
        )
    factory.assert_not_called()
    engine.connect.assert_not_called()
