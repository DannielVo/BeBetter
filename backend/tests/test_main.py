import importlib
import sys
from pathlib import Path
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core import config  # noqa: E402

DUMMY_DATABASE_URL = (
    "postgresql+psycopg://dummy_user:dummy_secret_pass@dummy.host.local:5432/dummy_db?sslmode=require"
)


@pytest.fixture
def main_module(monkeypatch: pytest.MonkeyPatch, tmp_path: Path):
    """Import/reload app.main with isolated dummy settings and no live DB."""
    empty_env = tmp_path / "empty.env"
    empty_env.write_text("", encoding="utf-8")
    monkeypatch.setitem(config.Settings.model_config, "env_file", empty_env)
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DATABASE_URL", DUMMY_DATABASE_URL)
    config.get_settings.cache_clear()

    if "app.core.database" in sys.modules:
        importlib.reload(sys.modules["app.core.database"])
    if "app.main" in sys.modules:
        module = importlib.reload(sys.modules["app.main"])
    else:
        module = importlib.import_module("app.main")

    yield module

    module.engine.dispose()
    config.get_settings.cache_clear()


def test_root_and_health_endpoints(main_module):
    with TestClient(main_module.app) as client:
        root_response = client.get("/")
        health_response = client.get("/health")

    assert root_response.status_code == 200
    assert root_response.json() == {"message": "Welcome to BeBetter API"}

    assert health_response.status_code == 200
    assert health_response.json() == {"status": "ok"}


def test_lifespan_validates_config_and_disposes_engine_without_live_db(
    main_module, monkeypatch: pytest.MonkeyPatch
):
    connect_spy = MagicMock()
    dispose_spy = MagicMock()
    monkeypatch.setattr(main_module.engine, "connect", connect_spy)
    monkeypatch.setattr(main_module.engine, "dispose", dispose_spy)

    with TestClient(main_module.app) as client:
        response = client.get("/health")
        assert response.status_code == 200
        connect_spy.assert_not_called()
        dispose_spy.assert_not_called()

    connect_spy.assert_not_called()
    dispose_spy.assert_called_once()
