"""Offline schema and mapping checks; PostgreSQL enforcement is tested separately."""

import importlib
import os
import subprocess
import sys
import warnings
from pathlib import Path
from uuid import uuid4

import pytest
from sqlalchemy import Boolean, CheckConstraint, DateTime, String, Text
from sqlalchemy import UniqueConstraint, inspect
from sqlalchemy.dialects import postgresql
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.exc import SAWarning
from sqlalchemy.orm import configure_mappers, sync
from sqlalchemy.schema import CreateIndex, CreateTable

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core.base import Base  # noqa: E402
from app.models import (  # noqa: E402
    Collection,
    KnownWord,
    ScanSession,
    User,
    Vocabulary,
)

MODELS = (User, Collection, Vocabulary, KnownWord, ScanSession)
DIALECT = postgresql.dialect()
COLUMNS = {
    "users": {
        "id": UUID, "clerk_user_id": String,
        "created_at": DateTime, "updated_at": DateTime,
    },
    "collections": {
        "id": UUID, "user_id": UUID, "name": String, "description": Text,
        "is_default": Boolean, "created_at": DateTime, "updated_at": DateTime,
    },
    "vocabularies": {
        "id": UUID, "user_id": UUID, "collection_id": UUID, "source_scan_id": UUID,
        "word": Text, "lemma": Text, "normalized_lemma": Text,
        "part_of_speech": String, "meaning_vi": Text, "example_sentence": Text,
        "source_type": String, "created_at": DateTime, "updated_at": DateTime,
    },
    "known_words": {
        "id": UUID, "user_id": UUID, "lemma": Text, "normalized_lemma": Text,
        "part_of_speech": String, "created_at": DateTime,
    },
    "scan_sessions": {
        "id": UUID, "user_id": UUID, "source_type": String,
        "extracted_text": Text, "candidates": JSONB, "created_at": DateTime,
    },
}
NULLABLE = {
    ("collections", "description"),
    ("vocabularies", "source_scan_id"),
    ("vocabularies", "example_sentence"),
}
LENGTHS = {
    ("users", "clerk_user_id"): 255,
    ("collections", "name"): 100,
    ("vocabularies", "part_of_speech"): 30,
    ("known_words", "part_of_speech"): 30,
    ("vocabularies", "source_type"): 20,
    ("scan_sessions", "source_type"): 20,
}


def test_registry_contains_exactly_five_shared_models():
    assert set(Base.metadata.tables) == {"public." + name for name in COLUMNS}
    assert {mapper.class_ for mapper in Base.registry.mappers} == set(MODELS)
    assert Base.metadata.schema == "public"
    for model in MODELS:
        assert issubclass(model, Base)
        assert model.metadata is Base.metadata
        assert model.registry is Base.registry
        assert model.__table__.schema == "public"


def test_fresh_model_import_and_mapping_need_no_settings_engine_or_connection():
    code = r'''
import os
import sys
import warnings
from unittest.mock import patch

from pydantic_settings import BaseSettings
from sqlalchemy.exc import SAWarning
from sqlalchemy.orm import configure_mappers


def forbid(*args, **kwargs):
    raise AssertionError("ORM import attempted runtime database configuration")


def guard(event, args):
    if event == "socket.connect":
        raise AssertionError("Offline ORM check attempted a network connection")
    if event == "open" and isinstance(args[0], (str, bytes, os.PathLike)):
        if os.fsdecode(args[0]).lower().endswith(".env"):
            raise AssertionError("ORM import attempted to read an environment file")


sys.addaudithook(guard)
with (
    patch.object(BaseSettings, "__init__", forbid),
    patch("sqlalchemy.create_engine", forbid),
):
    with warnings.catch_warnings():
        warnings.simplefilter("error", SAWarning)
        import app.models
        from app.core.base import Base
        configure_mappers()
        assert len(Base.metadata.tables) == 5

assert "app.core.config" not in sys.modules
assert "app.core.database" not in sys.modules
assert "app.main" not in sys.modules
'''
    env = os.environ.copy()
    for key in tuple(env):
        if key.upper() in {"DATABASE_URL", "APP_NAME", "APP_ENV"}:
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


@pytest.mark.parametrize("model", MODELS, ids=lambda model: model.__tablename__)
def test_approved_columns_types_nullability_and_primary_keys(model):
    table = model.__table__
    assert set(table.c.keys()) == set(COLUMNS[table.name])
    assert [column.name for column in table.primary_key] == ["id"]
    for column in table.c:
        assert type(column.type) is COLUMNS[table.name][column.name]
        assert column.nullable is ((table.name, column.name) in NULLABLE)
        if isinstance(column.type, UUID):
            assert column.type.as_uuid is True
        if isinstance(column.type, DateTime):
            assert column.type.timezone is True
        if type(column.type) is String:
            assert column.type.length == LENGTHS[table.name, column.name]


@pytest.mark.parametrize("model", MODELS, ids=lambda model: model.__tablename__)
def test_server_defaults_and_timestamp_update_behavior(model):
    table = model.__table__
    assert str(table.c.id.server_default.arg) == "gen_random_uuid()"
    assert str(table.c.created_at.server_default.arg) == "now()"
    if table.name in {"users", "collections", "vocabularies"}:
        assert str(table.c.updated_at.server_default.arg) == "now()"
        assert str(table.c.updated_at.onupdate.arg) == "now()"
    else:
        assert "updated_at" not in table.c
    if table.name == "collections":
        default = table.c.is_default.server_default.arg.compile(dialect=DIALECT)
        assert str(default) == "false"
    for column in table.c:
        assert column.default is None
        assert column.server_onupdate is None
        if column.name != "updated_at":
            assert column.onupdate is None
        if column.name not in {"id", "created_at", "updated_at", "is_default"}:
            assert column.server_default is None


@pytest.mark.parametrize(
    "model, expected",
    [
        (User, {("clerk_user_id",)}),
        (Collection, {("user_id", "id")}),
        (Vocabulary, {("user_id", "normalized_lemma", "part_of_speech")}),
        (KnownWord, {("user_id", "normalized_lemma", "part_of_speech")}),
        (ScanSession, {("user_id", "id")}),
    ],
    ids=["users", "collections", "vocabularies", "known_words", "scan_sessions"],
)
def test_unique_constraints(model, expected):
    actual = {
        tuple(column.name for column in constraint.columns)
        for constraint in model.__table__.constraints
        if isinstance(constraint, UniqueConstraint)
    }
    assert actual == expected


@pytest.mark.parametrize("model", MODELS, ids=lambda model: model.__tablename__)
def test_foreign_keys_enforce_same_owner_and_approved_delete_actions(model):
    expected = set()
    if model is not User:
        expected.add((("user_id",), ("public.users.id",), "CASCADE"))
    if model is Vocabulary:
        expected.update({
            (
                ("user_id", "collection_id"),
                ("public.collections.user_id", "public.collections.id"),
                "CASCADE",
            ),
            (
                ("user_id", "source_scan_id"),
                ("public.scan_sessions.user_id", "public.scan_sessions.id"),
                "SET NULL (source_scan_id)",
            ),
        })
    actual = set()
    for fk in model.__table__.foreign_key_constraints:
        actual.add((
            tuple(column.name for column in fk.columns),
            tuple(element.target_fullname for element in fk.elements),
            fk.ondelete,
        ))
        assert fk.onupdate is None
        assert fk.match in (None, "SIMPLE")
        assert not fk.deferrable
    assert actual == expected


def test_only_approved_source_type_checks_exist():
    checks = {
        (table.name, str(constraint.sqltext))
        for table in Base.metadata.tables.values()
        for constraint in table.constraints
        if isinstance(constraint, CheckConstraint)
    }
    assert checks == {
        ("vocabularies", "source_type IN ('manual', 'image', 'text')"),
        ("scan_sessions", "source_type IN ('image', 'text')"),
    }


def test_indexes_are_limited_to_default_collection_and_composite_foreign_keys():
    indexes = [
        index for table in Base.metadata.tables.values() for index in table.indexes
    ]
    assert len(indexes) == 3
    default_index, = Collection.__table__.indexes
    assert default_index.unique is True
    assert [column.name for column in default_index.columns] == ["user_id"]
    predicate = default_index.dialect_options["postgresql"]["where"]
    assert str(predicate) == "is_default = TRUE"
    ddl = str(CreateIndex(default_index).compile(dialect=DIALECT))
    assert "WHERE is_default = TRUE" in ddl
    supporting = {
        tuple(column.name for column in index.columns)
        for index in Vocabulary.__table__.indexes
    }
    assert supporting == {("user_id", "collection_id"), ("user_id", "source_scan_id")}
    for index in Vocabulary.__table__.indexes:
        assert index.unique is False
        assert index.dialect_options["postgresql"]["where"] is None
        assert "CREATE INDEX" in str(CreateIndex(index).compile(dialect=DIALECT))


@pytest.mark.parametrize("model", MODELS, ids=lambda model: model.__tablename__)
def test_postgresql_ddl_compiles_with_named_constraints(model):
    table = model.__table__
    ddl = str(CreateTable(table).compile(dialect=DIALECT))
    assert "CREATE TABLE public." + table.name in ddl
    assert "id UUID DEFAULT gen_random_uuid() NOT NULL" in ddl
    assert "TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL" in ddl
    assert "CONSTRAINT pk_" + table.name + " PRIMARY KEY (id)" in ddl
    for constraint in table.constraints:
        assert constraint.name
        assert "CONSTRAINT " + constraint.name in ddl
    if model is Vocabulary:
        assert (
            "FOREIGN KEY(user_id, source_scan_id) REFERENCES public.scan_sessions "
            "(user_id, id) ON DELETE SET NULL (source_scan_id)"
        ) in ddl
        assert (
            "FOREIGN KEY(user_id, collection_id) REFERENCES public.collections "
            "(user_id, id) ON DELETE CASCADE"
        ) in ddl
    if model is ScanSession:
        assert "candidates JSONB NOT NULL" in ddl


def test_mapper_configuration_and_reciprocal_database_managed_relationships():
    with warnings.catch_warnings():
        warnings.simplefilter("error", SAWarning)
        configure_mappers()
    parents = {
        User: {"collections", "vocabularies", "known_words", "scan_sessions"},
        Collection: {"vocabularies"},
        ScanSession: {"vocabularies"},
    }
    for model in MODELS:
        mapper = inspect(model)
        for rel in mapper.relationships:
            assert rel.back_populates
            assert rel.mapper.relationships[rel.back_populates].mapper is mapper
            assert "delete" not in rel.cascade
            assert "delete-orphan" not in rel.cascade
            if rel.key in parents.get(model, set()):
                assert rel.passive_deletes == "all"


@pytest.mark.parametrize(
    "relationship_name, parent_model, reference_column",
    [
        ("collection", Collection, "collection_id"),
        ("source_scan", ScanSession, "source_scan_id"),
    ],
)
def test_composite_relationships_load_with_owner_but_write_only_the_reference(
    relationship_name, parent_model, reference_column
):
    rel = inspect(Vocabulary).relationships[relationship_name]
    assert rel.synchronize_pairs == [
        (parent_model.__table__.c.id, Vocabulary.__table__.c[reference_column])
    ]
    ownership_pair = (Vocabulary.__table__.c.user_id, parent_model.__table__.c.user_id)
    assert ownership_pair in rel.local_remote_pairs
    reverse = inspect(parent_model).relationships.vocabularies
    assert reverse.synchronize_pairs == rel.synchronize_pairs
    owner_rel = inspect(Vocabulary).relationships.user
    assert owner_rel.synchronize_pairs == [
        (User.__table__.c.id, Vocabulary.__table__.c.user_id)
    ]


@pytest.mark.parametrize(
    "relationship_name, parent_model, reference_column",
    [
        ("collection", Collection, "collection_id"),
        ("source_scan", ScanSession, "source_scan_id"),
    ],
)
@pytest.mark.parametrize(
    "different_owner", [False, True], ids=["same-owner", "other-owner"]
)
@pytest.mark.parametrize(
    "from_parent", [False, True], ids=["child-assignment", "parent-append"]
)
def test_relationship_synchronization_cannot_overwrite_ownership(
    relationship_name, parent_model, reference_column, different_owner, from_parent
):
    owner_id = uuid4()
    parent = parent_model(id=uuid4(), user_id=uuid4() if different_owner else owner_id)
    vocabulary = Vocabulary(id=uuid4(), user_id=owner_id)
    if from_parent:
        parent.vocabularies.append(vocabulary)
    else:
        setattr(vocabulary, relationship_name, parent)
    assert getattr(vocabulary, relationship_name) is parent
    assert vocabulary in parent.vocabularies
    rel = inspect(Vocabulary).relationships[relationship_name]
    # Exercise the actual SQLAlchemy flush synchronizer in memory, without a bind.
    sync.populate(
        inspect(parent),
        inspect(parent_model),
        inspect(vocabulary),
        inspect(Vocabulary),
        rel.synchronize_pairs,
        None,
        False,
    )
    assert getattr(vocabulary, reference_column) == parent.id
    assert vocabulary.user_id == owner_id
    # A mismatched owner is left for the composite FK to reject in PostgreSQL.
    if different_owner:
        assert vocabulary.user_id != parent.user_id


def test_unlinking_scan_clears_only_source_scan_id():
    owner_id = uuid4()
    scan = ScanSession(id=uuid4(), user_id=owner_id)
    vocabulary = Vocabulary(user_id=owner_id, source_scan_id=scan.id, source_scan=scan)
    vocabulary.source_scan = None
    rel = inspect(Vocabulary).relationships.source_scan
    sync.clear(inspect(vocabulary), inspect(Vocabulary), rel.synchronize_pairs)
    assert vocabulary.source_scan_id is None
    assert vocabulary.user_id == owner_id


def test_database_reexports_same_base_after_module_reload(monkeypatch):
    from app.core import config

    monkeypatch.setitem(config.Settings.model_config, "env_file", None)
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv(
        "DATABASE_URL",
        "postgresql+psycopg://dummy_user:dummy_pass@dummy.host.local:5432/dummy_db"
        "?sslmode=require",
    )
    config.get_settings.cache_clear()
    database = importlib.import_module("app.core.database")
    old_engine = database.engine
    try:
        database = importlib.reload(database)
        assert database.Base is Base
        assert database.Base.metadata is Base.metadata
        assert all(model.metadata is database.Base.metadata for model in MODELS)
    finally:
        old_engine.dispose()
        database.engine.dispose()
        config.get_settings.cache_clear()
