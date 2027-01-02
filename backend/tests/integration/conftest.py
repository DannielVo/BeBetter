"""Opt-in PostgreSQL integration fixtures restricted to BeBetter-Test."""

from collections import defaultdict
from collections.abc import Generator
import sys
from uuid import UUID

import pytest
from sqlalchemy import Engine, event, inspect, select, text
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.core.database_engine import create_db_engine
from app.core.database_safety import validate_test_database
from app.models import Collection, KnownWord, ScanSession, User, Vocabulary

MODELS = (User, Collection, ScanSession, KnownWord, Vocabulary)
TEST_SYSTEM_IDENTIFIER = "7721815122652821074"
APPLICATION_SYSTEM_IDENTIFIER = "7721814161810208152"


def pytest_addoption(parser):
    parser.addoption(
        "--run-live-test-database",
        action="store_true",
        default=False,
        help="Run opt-in integration tests exclusively against BeBetter-Test.",
    )


@pytest.fixture(autouse=True)
def isolated_database_environment():
    """Override offline env stripping only inside this integration directory."""
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture(scope="session")
def live_test_engine(request) -> Generator[Engine, None, None]:
    """Validate configuration and live identity before allowing any test writes."""
    if not request.config.getoption("--run-live-test-database"):
        pytest.skip("Live PostgreSQL tests require --run-live-test-database.")

    engine = None
    try:
        get_settings.cache_clear()
        selected = validate_test_database(get_settings(), "test")
        if "app.core.database" in sys.modules:
            pytest.fail("Application database module must not be imported.", pytrace=False)
        engine = create_db_engine(selected.url.get_secret_value())
        with engine.connect() as connection:
            with connection.begin():
                connection.exec_driver_sql("SET TRANSACTION READ ONLY")
                assert connection.exec_driver_sql("SHOW transaction_read_only").scalar_one() == "on"
                assert connection.exec_driver_sql("SELECT 1").scalar_one() == 1
                assert connection.connection.driver_connection.pgconn.ssl_in_use
                identifier = connection.exec_driver_sql(
                    "SELECT system_identifier::text FROM pg_control_system()"
                ).scalar_one()
                assert isinstance(identifier, str)
                assert identifier == TEST_SYSTEM_IDENTIFIER
                assert identifier != APPLICATION_SYSTEM_IDENTIFIER
                revision = connection.exec_driver_sql(
                    "SELECT version_num FROM public.alembic_version"
                ).scalars().all()
                assert revision == ["a8e714b05899"]
                assert {model.__tablename__ for model in MODELS}.issubset(
                    inspect(connection).get_table_names(schema="public")
                )
    except Exception as exc:
        if engine is not None:
            engine.dispose()
        pytest.fail(
            f"Test database preflight rejected ({type(exc).__name__}); "
            "raw details withheld to protect credentials.",
            pytrace=False,
        )

    try:
        yield engine
    finally:
        outstanding = engine.pool.checkedout()
        engine.dispose()
        assert outstanding == 0, "Integration tests leaked database connections."
        assert "app.core.database" not in sys.modules


@pytest.fixture
def live_session(live_test_engine) -> Generator[Session, None, None]:
    """Contain Session.commit() in savepoints and verify cleanup after rollback."""
    created_ids: dict[type, set[UUID]] = defaultdict(set)

    def track_inserted(session, flush_context):
        for instance in session.new:
            if type(instance) in MODELS:
                assert instance.id is not None
                created_ids[type(instance)].add(instance.id)

    with live_test_engine.connect() as connection:
        transaction = connection.begin()
        # Match application session options without importing its global app Engine.
        factory = sessionmaker(
            bind=connection,
            class_=Session,
            autocommit=False,
            autoflush=False,
            expire_on_commit=False,
            join_transaction_mode="create_savepoint",
        )
        session = factory()
        event.listen(session, "after_flush", track_inserted)
        try:
            yield session
        finally:
            try:
                session.close()
            finally:
                active = transaction.is_active
                transaction.rollback()
            assert active, "Test escaped its outer rollback-only transaction."
            with connection.begin():
                connection.exec_driver_sql("SET TRANSACTION READ ONLY")
                for model, identifiers in created_ids.items():
                    remaining = connection.scalars(
                        select(model.id).where(model.id.in_(identifiers))
                    ).all()
                    assert not remaining, (
                        f"Cleanup failed for test-created {model.__tablename__} records."
                    )
            print(
                "Cleanup verified: "
                f"{sum(map(len, created_ids.values()))} inserted record IDs absent."
            )

