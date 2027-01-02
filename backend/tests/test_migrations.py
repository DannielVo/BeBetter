"""Verify the frozen Alembic revision offline, without database reflection."""

import ast
from contextlib import nullcontext
from io import StringIO
import os
from pathlib import Path
import re
import runpy
import subprocess
import sys
from unittest.mock import Mock, patch

import pytest
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.schema import AddConstraint, CreateIndex, CreateTable

from alembic import command
from alembic.config import Config
from alembic.migration import MigrationContext
from alembic.operations import Operations
from alembic.script import ScriptDirectory

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core.base import Base  # noqa: E402
import app.models  # noqa: E402,F401

REVISION = "c31f07a4d2b8"
HEAD_REVISION = "a8e714b05899"
TABLE_ORDER = ["users", "collections", "scan_sessions", "known_words", "vocabularies"]
DIALECT = postgresql.dialect()


def alembic_config(output=None):
    return Config(
        str(BACKEND_ROOT / "alembic.ini"),
        output_buffer=output,
        stdout=StringIO(),
    )


@pytest.fixture(scope="module")
def revision():
    scripts = ScriptDirectory.from_config(alembic_config())
    return scripts.get_revision(REVISION)


@pytest.fixture(scope="module")
def offline_sql():
    upgrade = StringIO()
    command.upgrade(alembic_config(upgrade), "head", sql=True)
    downgrade = StringIO()
    command.downgrade(alembic_config(downgrade), "head:base", sql=True)
    return upgrade.getvalue(), downgrade.getvalue()


@pytest.fixture(scope="module")
def environment():
    configure = Mock()
    with patch.multiple(
        "alembic.context",
        config=Config(),
        is_offline_mode=lambda: True,
        configure=configure,
        begin_transaction=nullcontext,
        run_migrations=Mock(),
        create=True,
    ):
        namespace = runpy.run_path(str(BACKEND_ROOT / "alembic" / "env.py"))
    return namespace, configure.call_args.kwargs


@pytest.fixture(scope="module")
def migration_tables(revision):
    tables = []
    output = StringIO()
    migration_context = MigrationContext.configure(
        dialect_name="postgresql",
        opts={"as_sql": True, "output_buffer": output, "target_metadata": Base.metadata},
    )
    create_table = Operations.create_table

    def record_table(operations, *args, **kwargs):
        table = create_table(operations, *args, **kwargs)
        tables.append(table)
        return table

    with patch.object(Operations, "create_table", record_table):
        with Operations.context(migration_context):
            revision.module.upgrade()
    return tables, output.getvalue()


def normalized(sql):
    return " ".join(str(sql).split())


def test_configuration_revision_graph_and_history(revision):
    config = alembic_config()
    assert config.get_main_option("sqlalchemy.url") is None
    scripts = ScriptDirectory.from_config(config)
    assert Path(scripts.dir) == BACKEND_ROOT / "alembic"
    assert scripts.get_heads() == [HEAD_REVISION]
    assert scripts.get_bases() == [REVISION]
    assert [item.revision for item in scripts.walk_revisions()] == [
        HEAD_REVISION,
        REVISION,
    ]
    assert revision.down_revision is None
    assert revision.dependencies is None
    head = scripts.get_revision(HEAD_REVISION)
    assert head.down_revision == REVISION
    command.heads(config)
    command.history(config)
    assert REVISION in config.stdout.getvalue()
    assert HEAD_REVISION in config.stdout.getvalue()
    assert "<base>" in config.stdout.getvalue()


def test_offline_environment_integrates_only_shared_metadata(environment):
    namespace, options = environment
    assert namespace["target_metadata"] is Base.metadata
    assert options["target_metadata"] is Base.metadata
    assert set(Base.metadata.tables) == {"public." + name for name in TABLE_ORDER}
    assert options["dialect_name"] == "postgresql"
    assert options["literal_binds"] is True
    assert options["version_table_schema"] == "public"
    assert options["include_schemas"] is True
    assert options["compare_type"] is True
    assert options["compare_server_default"] is True
    assert "url" not in options and "connection" not in options


@pytest.mark.parametrize(
    "schema, default_schema, table_name, allowed",
    [
        ("public", "public", "users", True),
        (None, "public", "users", True),
        (None, "private", "users", False),
        ("public", "private", "users", True),
        ("auth", "public", "users", False),
        ("storage", "public", "objects", False),
        ("public", "public", "unrelated", False),
        ("public", "public", "review_states", False),
        ("public", "public", "review_histories", False),
    ],
)
def test_reflection_and_object_filters_preserve_unrelated_objects(
    environment, schema, default_schema, table_name, allowed
):
    namespace, _ = environment
    include_name = namespace["include_name"]
    include_object = namespace["include_object"]
    assert include_name(
        table_name, "table", {"schema_name": schema}, default_schema=default_schema
    ) is allowed
    table = sa.Table(
        table_name, sa.MetaData(), sa.Column("id", sa.Integer), schema=schema
    )
    assert include_object(
        table, table_name, "table", True, None, default_schema=default_schema
    ) is allowed
    assert include_object(
        table.c.id, "id", "column", False, None, default_schema=default_schema
    ) is allowed
    if table_name == "users":
        assert include_name(
            schema, "schema", {}, default_schema=default_schema
        ) is allowed


def test_offline_commands_cannot_read_credentials_create_engine_or_connect():
    code = r'''
from io import StringIO
import os
import sys
from unittest.mock import patch

from pydantic_settings import BaseSettings
from alembic import command
from alembic.config import Config


def forbid(*args, **kwargs):
    raise AssertionError("Offline migration attempted runtime database access")


def guard(event, args):
    if event == "socket.connect":
        raise AssertionError("Offline migration attempted a network connection")
    if event == "open" and isinstance(args[0], (str, bytes, os.PathLike)):
        if os.fsdecode(args[0]).lower().endswith(".env"):
            raise AssertionError("Offline migration attempted to read .env")


sys.addaudithook(guard)
output = StringIO()
config = Config("alembic.ini", output_buffer=output, stdout=StringIO())
# A fake URL tests percent encoding without reading any real configuration.
config.set_main_option(
    "sqlalchemy.url",
    "postgresql+psycopg://fake:never_print_this%%25@invalid.local/db",
)
get_option = config.get_main_option


def guarded_option(name, *args, **kwargs):
    if name == "sqlalchemy.url":
        raise AssertionError("Offline mode requested a credential-bearing URL")
    return get_option(name, *args, **kwargs)


config.get_main_option = guarded_option
with (
    patch.object(BaseSettings, "__init__", forbid),
    patch("sqlalchemy.create_engine", forbid),
):
    command.heads(config)
    command.history(config)
    command.upgrade(config, "head", sql=True)
    command.downgrade(config, "head:base", sql=True)
assert "CREATE TABLE public.users" in output.getvalue()
assert "DROP TABLE public.users" in output.getvalue()
assert "never_print_this" not in output.getvalue()
assert "app.core.config" not in sys.modules
assert "app.core.database" not in sys.modules
assert "app.main" not in sys.modules
'''
    env = os.environ.copy()
    for key in tuple(env):
        if key.upper() in {"DATABASE_URL", "APP_ENV", "APP_NAME"}:
            del env[key]
    result = subprocess.run(
        [sys.executable, "-B", "-c", code],
        cwd=BACKEND_ROOT,
        env=env,
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )
    assert result.returncode == 0, result.stdout + result.stderr
    assert "never_print_this" not in result.stdout + result.stderr


def test_upgrade_and_downgrade_sql_are_ordered_and_limited_to_owned_objects(offline_sql):
    upgrade, downgrade = offline_sql
    assert re.findall(r"CREATE TABLE public\.(\w+)", upgrade) == [
        "alembic_version", *TABLE_ORDER
    ]
    assert re.findall(r"DROP TABLE public\.(\w+)", downgrade) == list(
        reversed(TABLE_ORDER)
    )
    assert upgrade.lstrip().startswith("BEGIN;")
    assert upgrade.rstrip().endswith("COMMIT;")
    assert downgrade.lstrip().startswith("BEGIN;")
    assert downgrade.rstrip().endswith("COMMIT;")
    for sql in (upgrade, downgrade):
        assert "DROP SCHEMA" not in sql
        assert "review_states" not in sql and "review_histories" not in sql
        assert "auth." not in sql and "storage." not in sql
        assert "SELECT " not in sql
    assert REVISION in upgrade and REVISION in downgrade
    assert HEAD_REVISION in upgrade and HEAD_REVISION in downgrade
    assert "REVOKE ALL PRIVILEGES ON TABLE" in upgrade
    assert "ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public" in upgrade


def test_frozen_migration_matches_accepted_orm_ddl(migration_tables):
    tables, sql = migration_tables
    orm_ddl_before = {
        name: str(CreateTable(table).compile(dialect=DIALECT))
        for name, table in Base.metadata.tables.items()
    }
    assert [table.name for table in tables] == TABLE_ORDER
    for table in tables:
        expected = Base.metadata.tables[table.fullname]
        assert table.schema == "public"
        assert [column.name for column in table.c] == list(expected.c.keys())
        for actual_column, expected_column in zip(table.c, expected.c):
            assert str(actual_column.type.compile(dialect=DIALECT)) == str(
                expected_column.type.compile(dialect=DIALECT)
            )
            assert actual_column.nullable == expected_column.nullable
            actual_default = actual_column.server_default
            expected_default = expected_column.server_default
            assert (actual_default is None) == (expected_default is None)
            if expected_default is not None:
                assert normalized(actual_default.arg.compile(dialect=DIALECT)) == normalized(
                    expected_default.arg.compile(dialect=DIALECT)
                )
        actual_constraints = {
            normalized(AddConstraint(item, isolate_from_table=False).compile(dialect=DIALECT))
            for item in table.constraints
        }
        expected_constraints = {
            normalized(AddConstraint(item, isolate_from_table=False).compile(dialect=DIALECT))
            for item in expected.constraints
        }
        assert actual_constraints == expected_constraints
    actual_indexes = {
        normalized(statement)
        for statement in sql.split(";")
        if statement.lstrip().startswith(("CREATE INDEX", "CREATE UNIQUE INDEX"))
    }
    expected_indexes = {
        normalized(CreateIndex(index).compile(dialect=DIALECT))
        for table in Base.metadata.tables.values()
        for index in table.indexes
    }
    assert actual_indexes == expected_indexes
    assert orm_ddl_before == {
        name: str(CreateTable(table).compile(dialect=DIALECT))
        for name, table in Base.metadata.tables.items()
    }


def test_critical_delete_actions_and_indexes_survive_migration_rendering(offline_sql):
    upgrade, downgrade = map(normalized, offline_sql)
    assert "ON DELETE SET NULL (source_scan_id)" in upgrade
    assert "ON DELETE SET NULL (user_id" not in upgrade
    assert upgrade.count("ON DELETE CASCADE") == 5
    assert "WHERE is_default = TRUE" in upgrade
    assert upgrade.count("DEFAULT gen_random_uuid() NOT NULL") == 5
    assert upgrade.count("TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL") == 8
    assert "is_default BOOLEAN DEFAULT false NOT NULL" in upgrade
    assert re.findall(r"DROP INDEX public\.(\w+)", downgrade) == [
        "ix_vocabularies_user_id_source_scan_id",
        "ix_vocabularies_user_id_collection_id",
        "uq_collections_default_user",
    ]


def test_revision_is_self_contained_and_uses_only_approved_ddl_operations(revision):
    source = Path(revision.path).read_text(encoding="utf-8")
    tree = ast.parse(source)
    for node in ast.walk(tree):
        if isinstance(node, ast.ImportFrom):
            assert not (node.module or "").startswith("app")
        if isinstance(node, ast.Import):
            assert not any(alias.name.startswith("app") for alias in node.names)
    assert "create_all" not in source
    calls = {
        node.func.attr
        for node in ast.walk(tree)
        if isinstance(node, ast.Call)
        and isinstance(node.func, ast.Attribute)
        and isinstance(node.func.value, ast.Name)
        and node.func.value.id == "op"
    }
    assert calls == {"create_table", "create_index", "drop_table", "drop_index", "f"}
