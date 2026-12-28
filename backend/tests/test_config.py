import sys
from pathlib import Path

import pytest
from pydantic import ValidationError

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core import config  # noqa: E402

DUMMY_DATABASE_URL = (
    "postgresql+psycopg://dummy_user:dummy_secret_pass@dummy.host.local:5432/dummy_db?sslmode=require"
)


@pytest.fixture(autouse=True)
def isolated_env(monkeypatch: pytest.MonkeyPatch):
    """Prevent tests from reading the real backend/.env or inheriting real env vars."""
    monkeypatch.delenv("APP_NAME", raising=False)
    monkeypatch.delenv("APP_ENV", raising=False)
    monkeypatch.delenv("DATABASE_URL", raising=False)
    config.get_settings.cache_clear()
    yield
    config.get_settings.cache_clear()


def test_valid_configuration(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("APP_NAME", "BeBetter Test")
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DATABASE_URL", DUMMY_DATABASE_URL)

    settings = config.Settings(_env_file=None)

    assert settings.APP_NAME == "BeBetter Test"
    assert settings.APP_ENV == "test"
    assert settings.DATABASE_URL.get_secret_value() == DUMMY_DATABASE_URL


@pytest.mark.parametrize("env_value", ["development", "test", "production"])
def test_supported_environments(monkeypatch: pytest.MonkeyPatch, env_value: str):
    monkeypatch.setenv("APP_ENV", env_value)
    monkeypatch.setenv("DATABASE_URL", DUMMY_DATABASE_URL)

    settings = config.Settings(_env_file=None)
    assert settings.APP_ENV == env_value


def test_missing_database_url_fails_fast():
    with pytest.raises(ValidationError):
        config.Settings(_env_file=None)


@pytest.mark.parametrize("empty_value", ["", "   "])
def test_empty_database_url_fails_fast(monkeypatch: pytest.MonkeyPatch, empty_value: str):
    monkeypatch.setenv("DATABASE_URL", empty_value)

    with pytest.raises(ValidationError):
        config.Settings(_env_file=None)


def test_empty_app_name_fails_fast(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("APP_NAME", "   ")
    monkeypatch.setenv("DATABASE_URL", DUMMY_DATABASE_URL)

    with pytest.raises(ValidationError):
        config.Settings(_env_file=None)


def test_invalid_app_env_fails_fast(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("APP_ENV", "staging")
    monkeypatch.setenv("DATABASE_URL", DUMMY_DATABASE_URL)

    with pytest.raises(ValidationError):
        config.Settings(_env_file=None)


@pytest.mark.parametrize(
    "bad_url",
    [
        "not-a-valid-url",
        "postgresql://dummy_user:dummy_pass@dummy.host.local:5432/dummy_db?sslmode=require",
        "sqlite:///./local.db",
        "postgresql+psycopg://:dummy_pass@dummy.host.local:5432/dummy_db?sslmode=require",
        "postgresql+psycopg://dummy_user@dummy.host.local:5432/dummy_db?sslmode=require",
        "postgresql+psycopg://dummy_user:dummy_pass@:5432/dummy_db?sslmode=require",
        "postgresql+psycopg://dummy_user:dummy_pass@dummy.host.local:5432/?sslmode=require",
        "postgresql+psycopg://dummy_user:dummy_pass@dummy.host.local:6543/dummy_db?sslmode=require",
        "postgresql+psycopg://dummy_user:dummy_pass@dummy.host.local/dummy_db?sslmode=require",
        "postgresql+psycopg://dummy_user:dummy_pass@dummy.host.local:5432/dummy_db",
        "postgresql+psycopg://dummy_user:dummy_pass@dummy.host.local:5432/dummy_db?sslmode=disable",
        "postgresql+psycopg://USERNAME:dummy_pass@dummy.host.local:5432/dummy_db?sslmode=require",
        "postgresql+psycopg://dummy_user:PASSWORD@dummy.host.local:5432/dummy_db?sslmode=require",
        "postgresql+psycopg://dummy_user:dummy_pass@HOST:5432/dummy_db?sslmode=require",
        "postgresql+psycopg://dummy_user:dummy_pass@dummy.host.local:5432/DATABASE?sslmode=require",
        "postgresql+psycopg://<user>:dummy_pass@dummy.host.local:5432/dummy_db?sslmode=require",
    ],
)
def test_invalid_database_url_fails_fast(monkeypatch: pytest.MonkeyPatch, bad_url: str):
    monkeypatch.setenv("DATABASE_URL", bad_url)

    with pytest.raises(ValidationError):
        config.Settings(_env_file=None)


def test_os_env_takes_precedence_over_env_file(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
):
    env_file = tmp_path / ".env"
    env_file.write_text(
        "APP_NAME=FromEnvFile\n"
        "APP_ENV=development\n"
        f"DATABASE_URL={DUMMY_DATABASE_URL}\n",
        encoding="utf-8",
    )
    os_url = (
        "postgresql+psycopg://os_user:os_secret@os.host.local:5432/os_db?sslmode=require"
    )
    monkeypatch.setenv("APP_NAME", "FromOSEnv")
    monkeypatch.setenv("DATABASE_URL", os_url)

    settings = config.Settings(_env_file=env_file)

    assert settings.APP_NAME == "FromOSEnv"
    assert settings.DATABASE_URL.get_secret_value() == os_url


def test_env_file_loading_is_independent_of_working_directory(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
):
    assert config.ENV_FILE_PATH == BACKEND_ROOT / ".env"

    fake_backend_env = tmp_path / "backend_env"
    fake_backend_env.write_text(
        f"APP_NAME=IsolatedApp\nAPP_ENV=test\nDATABASE_URL={DUMMY_DATABASE_URL}\n",
        encoding="utf-8",
    )
    other_cwd = tmp_path / "nested" / "workdir"
    other_cwd.mkdir(parents=True)
    monkeypatch.chdir(other_cwd)
    monkeypatch.setitem(config.Settings.model_config, "env_file", fake_backend_env)

    settings = config.get_settings()

    assert settings.APP_NAME == "IsolatedApp"
    assert settings.APP_ENV == "test"
    assert settings.DATABASE_URL.get_secret_value() == DUMMY_DATABASE_URL


def test_secret_masking_and_validation_error_protection(
    monkeypatch: pytest.MonkeyPatch,
):
    secret_password = "super_secret_password_123"
    valid_url = (
        f"postgresql+psycopg://dummy_user:{secret_password}@dummy.host.local:5432/dummy_db"
        "?sslmode=require"
    )
    monkeypatch.setenv("DATABASE_URL", valid_url)
    settings = config.Settings(_env_file=None)

    assert secret_password not in repr(settings)
    assert secret_password not in str(settings)

    invalid_parse_url = f"postgresql+psycopg://user:{secret_password}@host:badport/db"
    monkeypatch.setenv("DATABASE_URL", invalid_parse_url)
    with pytest.raises(ValidationError) as exc_info:
        config.Settings(_env_file=None)

    error_text = str(exc_info.value)
    assert secret_password not in error_text
    assert invalid_parse_url not in error_text


def test_get_settings_uses_lru_cache(monkeypatch: pytest.MonkeyPatch, tmp_path: Path):
    empty_env = tmp_path / "empty.env"
    empty_env.write_text("", encoding="utf-8")
    monkeypatch.setitem(config.Settings.model_config, "env_file", empty_env)
    monkeypatch.setenv("DATABASE_URL", DUMMY_DATABASE_URL)

    first = config.get_settings()
    second = config.get_settings()

    assert first is second
