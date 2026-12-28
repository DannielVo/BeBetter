import importlib
import sys
from pathlib import Path
from unittest.mock import MagicMock

import pytest
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import DeclarativeBase, Session

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core import config  # noqa: E402

DUMMY_DATABASE_URL = (
    "postgresql+psycopg://dummy_user:dummy_secret_pass@dummy.host.local:5432/dummy_db?sslmode=require"
)


@pytest.fixture
def database_module(monkeypatch: pytest.MonkeyPatch, tmp_path: Path):
    """Import/reload app.core.database with isolated dummy settings."""
    empty_env = tmp_path / "empty.env"
    empty_env.write_text("", encoding="utf-8")
    monkeypatch.setitem(config.Settings.model_config, "env_file", empty_env)
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DATABASE_URL", DUMMY_DATABASE_URL)
    config.get_settings.cache_clear()

    if "app.core.database" in sys.modules:
        module = importlib.reload(sys.modules["app.core.database"])
    else:
        module = importlib.import_module("app.core.database")

    yield module

    module.engine.dispose()
    config.get_settings.cache_clear()


def test_engine_and_pooling_configuration(database_module):
    engine = database_module.engine

    assert engine.dialect.name == "postgresql"
    assert engine.dialect.driver == "psycopg"
    assert engine.pool.size() == 3
    assert engine.pool._max_overflow == 2
    assert engine.pool._timeout == 30
    assert engine.pool._pre_ping is True
    assert engine.pool._recycle == 1800
    assert issubclass(database_module.Base, DeclarativeBase)


def test_get_db_yields_session_and_closes_without_implicit_commit(
    database_module, monkeypatch: pytest.MonkeyPatch
):
    mock_session = MagicMock(spec=Session)
    mock_factory = MagicMock(return_value=mock_session)
    monkeypatch.setattr(database_module, "SessionLocal", mock_factory)

    gen = database_module.get_db()
    yielded = next(gen)

    assert yielded is mock_session
    mock_session.commit.assert_not_called()
    mock_session.rollback.assert_not_called()
    mock_session.close.assert_not_called()

    with pytest.raises(StopIteration):
        next(gen)

    mock_session.commit.assert_not_called()
    mock_session.rollback.assert_not_called()
    mock_session.close.assert_called_once()


def test_get_db_rolls_back_and_reraises_on_exception(
    database_module, monkeypatch: pytest.MonkeyPatch
):
    mock_session = MagicMock(spec=Session)
    mock_factory = MagicMock(return_value=mock_session)
    monkeypatch.setattr(database_module, "SessionLocal", mock_factory)

    gen = database_module.get_db()
    next(gen)

    with pytest.raises(RuntimeError, match="boom"):
        gen.throw(RuntimeError("boom"))

    mock_session.rollback.assert_called_once()
    mock_session.close.assert_called_once()
    mock_session.commit.assert_not_called()


def test_check_database_connection_success_and_cleanup(database_module):
    mock_result = MagicMock()
    mock_result.scalar.return_value = 1

    mock_connection = MagicMock()
    mock_connection.execute.return_value = mock_result

    mock_context = MagicMock()
    mock_context.__enter__.return_value = mock_connection
    mock_context.__exit__.return_value = False

    mock_engine = MagicMock()
    mock_engine.connect.return_value = mock_context

    assert database_module.check_database_connection(target_engine=mock_engine) is True
    mock_engine.connect.assert_called_once()
    mock_connection.execute.assert_called_once()
    mock_context.__exit__.assert_called_once()


def test_check_database_connection_returns_false_on_unexpected_result(database_module):
    mock_result = MagicMock()
    mock_result.scalar.return_value = 0

    mock_connection = MagicMock()
    mock_connection.execute.return_value = mock_result

    mock_context = MagicMock()
    mock_context.__enter__.return_value = mock_connection
    mock_context.__exit__.return_value = False

    mock_engine = MagicMock()
    mock_engine.connect.return_value = mock_context

    assert database_module.check_database_connection(target_engine=mock_engine) is False
    mock_context.__exit__.assert_called_once()


def test_check_database_connection_handles_sqlalchemy_error_safely(
    database_module, caplog: pytest.LogCaptureFixture
):
    mock_engine = MagicMock()
    mock_engine.connect.side_effect = OperationalError(
        "SELECT 1", {}, Exception("connection refused with secret_password")
    )

    assert database_module.check_database_connection(target_engine=mock_engine) is False
    assert "secret_password" not in caplog.text
    assert DUMMY_DATABASE_URL not in caplog.text


def test_engine_dispose_calls_pool_dispose(database_module, monkeypatch: pytest.MonkeyPatch):
    dispose_spy = MagicMock()
    monkeypatch.setattr(database_module.engine, "dispose", dispose_spy)

    database_module.engine.dispose()

    dispose_spy.assert_called_once()
