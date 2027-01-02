"""Keep all offline tests independent of externally configured database targets."""

from pathlib import Path
import sys
from urllib.parse import quote

import pytest

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core.config import Settings, get_settings  # noqa: E402


@pytest.fixture(autouse=True)
def isolated_database_environment(monkeypatch):
    for name in (
        "APP_NAME", "APP_ENV", "DATABASE_URL", "TEST_DATABASE_URL",
        "DATABASE_EXPECTED_PROJECT_REF", "TEST_DATABASE_EXPECTED_PROJECT_REF",
    ):
        monkeypatch.delenv(name, raising=False)
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def pooler_url():
    def build(
        project_ref="a" * 20, *, role="postgres", password="synthetic_password_only",
        host="aws-0-us-east-1.pooler.supabase.com", database="postgres",
    ):
        return (
            f"postgresql+psycopg://{role}.{project_ref}:{quote(password, safe='')}"
            f"@{host}:5432/{database}?sslmode=require"
        )
    return build


@pytest.fixture
def database_settings(pooler_url):
    def build(**changes):
        values = {
            "APP_ENV": "test",
            "DATABASE_URL": pooler_url("a" * 20),
            "TEST_DATABASE_URL": pooler_url("b" * 20),
            "DATABASE_EXPECTED_PROJECT_REF": "a" * 20,
            "TEST_DATABASE_EXPECTED_PROJECT_REF": "b" * 20,
        }
        values.update(changes)
        return Settings(_env_file=None, **values)
    return build
