"""Synthetic configuration and project-isolation tests, without Engine creation."""

import traceback

import pytest
from pydantic import SecretStr

from app.core.config import Settings
from app.core.database_safety import (
    DatabaseSafetyError,
    resolve_database_target,
    session_pooler_project_ref,
    validate_test_database,
)


def test_application_only_settings_remain_valid(pooler_url):
    settings = Settings(_env_file=None, DATABASE_URL=pooler_url())
    assert settings.TEST_DATABASE_URL is None
    assert settings.DATABASE_EXPECTED_PROJECT_REF is None
    assert settings.TEST_DATABASE_EXPECTED_PROJECT_REF is None


def test_valid_optional_test_settings_are_secret(database_settings):
    settings = database_settings()
    assert isinstance(settings.TEST_DATABASE_URL, SecretStr)
    for representation in (repr(settings), str(settings)):
        assert "synthetic_password_only" not in representation
        assert settings.TEST_DATABASE_URL.get_secret_value() not in representation


@pytest.mark.parametrize(
    "url",
    [
        "", "not-a-url", "sqlite:///test.db",
        "postgresql+psycopg://fake:synthetic_secret@host:6543/postgres?sslmode=require",
        "postgresql+psycopg://fake:synthetic_secret@host:5432/postgres",
        "postgresql+psycopg://fake:synthetic_secret@host:bad/postgres?sslmode=require",
    ],
)
def test_invalid_supplied_test_url_rejected_without_secret_exposure(database_settings, url):
    settings = database_settings(TEST_DATABASE_URL=url)
    with pytest.raises(ValueError) as error:
        settings.require_test_database_url()
    with pytest.raises(DatabaseSafetyError):
        resolve_database_target(settings, "test", "upgrade")
    assert "TEST_DATABASE_URL" in str(error.value)
    assert "synthetic_secret" not in str(error.value)


def test_optional_test_environment_preserves_os_precedence(pooler_url, monkeypatch, tmp_path):
    env_file = tmp_path / "synthetic.env"
    env_file.write_text(
        "DATABASE_URL=" + pooler_url("a" * 20) + "\n"
        "TEST_DATABASE_URL=" + pooler_url("c" * 20) + "\n"
        "TEST_DATABASE_EXPECTED_PROJECT_REF=" + "c" * 20 + "\n",
        encoding="utf-8",
    )
    monkeypatch.setenv("TEST_DATABASE_URL", pooler_url("b" * 20))
    monkeypatch.setenv("TEST_DATABASE_EXPECTED_PROJECT_REF", "b" * 20)
    settings = Settings(_env_file=env_file)
    assert settings.TEST_DATABASE_URL.get_secret_value() == pooler_url("b" * 20)
    assert settings.TEST_DATABASE_EXPECTED_PROJECT_REF == "b" * 20


@pytest.mark.parametrize("target", ["app", "test"])
def test_correct_explicit_url_is_selected(database_settings, target):
    settings = database_settings()
    selected = resolve_database_target(settings, target, "upgrade")
    expected = settings.DATABASE_URL if target == "app" else settings.TEST_DATABASE_URL
    assert selected.url.get_secret_value() == expected.get_secret_value()
    assert selected.target == target
    assert selected.project_ref == ("a" if target == "app" else "b") * 20
    assert "synthetic_password_only" not in repr(selected)
    assert expected.get_secret_value() not in repr(selected)


def test_missing_test_url_has_no_application_fallback(database_settings):
    settings = database_settings(TEST_DATABASE_URL=None)
    assert resolve_database_target(settings, "app", "upgrade").target == "app"
    with pytest.raises(DatabaseSafetyError):
        resolve_database_target(settings, "test", "upgrade")


@pytest.mark.parametrize("field", ["DATABASE_EXPECTED_PROJECT_REF", "TEST_DATABASE_EXPECTED_PROJECT_REF"])
@pytest.mark.parametrize("reference", [None, "", "a" * 19, "a" * 21, "A" * 20, "1" * 20, " " + "a" * 20])
def test_missing_or_malformed_expected_references_fail_closed(
    database_settings, field, reference
):
    settings = database_settings(**{field: reference})
    with pytest.raises(DatabaseSafetyError):
        resolve_database_target(settings, "test", "upgrade")


@pytest.mark.parametrize(
    "field, reference",
    [("DATABASE_EXPECTED_PROJECT_REF", "c" * 20),
     ("TEST_DATABASE_EXPECTED_PROJECT_REF", "c" * 20)],
)
def test_mismatched_project_reference_rejected(database_settings, field, reference):
    settings = database_settings(**{field: reference})
    with pytest.raises(DatabaseSafetyError):
        resolve_database_target(settings, "test", "upgrade")


def test_equal_expected_project_references_rejected(database_settings):
    settings = database_settings(TEST_DATABASE_EXPECTED_PROJECT_REF="a" * 20)
    with pytest.raises(DatabaseSafetyError):
        resolve_database_target(settings, "test", "upgrade")


def test_same_project_rejected_even_when_host_role_password_database_differ(
    database_settings, pooler_url
):
    app_url = pooler_url("a" * 20)
    test_url = pooler_url(
        "a" * 20, role="test_role", password="different_synthetic_password",
        host="aws-1-eu-west-1.pooler.supabase.com", database="another_database",
    )
    assert app_url != test_url
    with pytest.raises(DatabaseSafetyError):
        resolve_database_target(
            database_settings(TEST_DATABASE_URL=test_url), "test", "upgrade"
        )


def test_swapped_application_and_test_urls_rejected(database_settings, pooler_url):
    settings = database_settings(
        DATABASE_URL=pooler_url("b" * 20), TEST_DATABASE_URL=pooler_url("a" * 20)
    )
    with pytest.raises(DatabaseSafetyError):
        resolve_database_target(settings, "test", "upgrade")


@pytest.mark.parametrize(
    "change",
    [
        {"project_ref": "a" * 19},
        {"project_ref": "a" * 21},
        {"project_ref": "A" * 20},
        {"project_ref": "a" * 20 + ".extra"},
        {"role": "postgres.extra"},
        {"host": "db." + "b" * 20 + ".supabase.co"},
        {"host": "aws-0-us-east-1.pooler.supabase.com.attacker.invalid"},
        {"host": "localhost"},
    ],
)
def test_unstructured_or_unsupported_session_pooler_identity_rejected(pooler_url, change):
    with pytest.raises(DatabaseSafetyError):
        session_pooler_project_ref(SecretStr(pooler_url(**change)))


@pytest.mark.parametrize(
    "override",
    ["host=elsewhere", "hostaddr=127.0.0.1", "user=postgres.other",
     "dbname=another", "port=6543", "service=another", "options=another"],
)
def test_libpq_routing_overrides_rejected(pooler_url, override):
    with pytest.raises(DatabaseSafetyError):
        session_pooler_project_ref(SecretStr(pooler_url() + "&" + override))


def test_encoded_password_and_custom_role_do_not_change_project_identity(pooler_url):
    url = pooler_url("b" * 20, role="test_role", password="synthetic:@%?#/password")
    assert session_pooler_project_ref(SecretStr(url)) == "b" * 20


@pytest.mark.parametrize("operation", ["upgrade", "downgrade"])
def test_test_database_operations_allowed_after_identity_validation(database_settings, operation):
    assert resolve_database_target(database_settings(), "test", operation).target == "test"


@pytest.mark.parametrize("target", ["app", None, "", "TEST"])
def test_destructive_testing_requires_explicit_test_target(database_settings, target):
    with pytest.raises(DatabaseSafetyError):
        validate_test_database(database_settings(), target)


def test_reusable_integration_guard_selects_only_test(database_settings):
    settings = database_settings()
    assert validate_test_database(settings, "test").url.get_secret_value() == (
        settings.TEST_DATABASE_URL.get_secret_value()
    )


def test_identity_errors_do_not_disclose_urls_or_passwords(database_settings, pooler_url):
    password = "synthetic_private_password"
    settings = database_settings(
        TEST_DATABASE_URL=pooler_url("c" * 20, password=password)
    )
    with pytest.raises(DatabaseSafetyError) as error:
        resolve_database_target(settings, "test", "upgrade")
    text = "".join(traceback.format_exception(error.value))
    assert password not in text
    assert settings.TEST_DATABASE_URL.get_secret_value() not in text


def test_unused_invalid_test_configuration_does_not_break_application(database_settings):
    settings = database_settings(TEST_DATABASE_URL="unused_invalid_test_url")
    assert resolve_database_target(settings, "app", "upgrade").target == "app"
    with pytest.raises(DatabaseSafetyError):
        resolve_database_target(settings, "test", "upgrade")


@pytest.mark.parametrize("database", ["host=elsewhere", "other/database", "other database"])
def test_database_name_cannot_embed_another_connection_identity(pooler_url, database):
    with pytest.raises(DatabaseSafetyError):
        session_pooler_project_ref(SecretStr(pooler_url(database=database)))


@pytest.mark.parametrize(
    "host",
    [
        "aws-0-ap-southeast-1.pooler.supabase.com",
        "aws-1-ap-southeast-1.pooler.supabase.com",
        "aws-0-us-east-1.pooler.supabase.com",
        "aws-12-eu-central-1.pooler.supabase.com",
        "aws-2-us-gov-west-1.pooler.supabase.com",
    ],
)
def test_pooler_instances_and_region_shapes_accept_encoded_credentials(
    database_settings, pooler_url, host, monkeypatch
):
    from unittest.mock import Mock

    factory = Mock(side_effect=AssertionError("Engine creation forbidden"))
    monkeypatch.setattr("app.core.database_engine.create_db_engine", factory)
    settings = database_settings(
        TEST_DATABASE_URL=pooler_url(
            "b" * 20, host=host, password="synthetic@password:with%reserved/characters"
        )
    )
    assert validate_test_database(settings, "test").project_ref == "b" * 20
    factory.assert_not_called()


@pytest.mark.parametrize(
    "host",
    [
        "aws--ap-southeast-1.pooler.supabase.com",
        "aws-x-ap-southeast-1.pooler.supabase.com",
        "aws--1-ap-southeast-1.pooler.supabase.com",
        "aws-0.pooler.supabase.com",
        "aws-0-.pooler.supabase.com",
        "aws-0-ap.pooler.supabase.com",
        "aws-0-ap-southeast.pooler.supabase.com",
        "aws-0-ap-1.pooler.supabase.com",
        "aws-0-ap--southeast-1.pooler.supabase.com",
        "aws-0-1-ap-southeast.pooler.supabase.com",
        "aws-0-ap-southeast-x.pooler.supabase.com",
        "aws-0-ap-south3ast-1.pooler.supabase.com",
        "aws-0-ap-southeast-1.pooler.supabase.co",
        "aws-0-ap-southeast-1.pooler.supabase-com",
        "aws-0-ap-southeast-1.pooler.supabase.com.attacker.invalid",
        "unexpected.aws-0-ap-southeast-1.pooler.supabase.com",
    ],
)
def test_malformed_regions_instances_and_deceptive_pooler_domains_rejected(
    pooler_url, host
):
    with pytest.raises(DatabaseSafetyError):
        session_pooler_project_ref(SecretStr(pooler_url(host=host)))


@pytest.mark.parametrize("instance", [0, 1])
def test_unencoded_password_separator_is_not_a_hostname_support_failure(
    pooler_url, instance
):
    from sqlalchemy.engine import make_url

    host = f"aws-{instance}-ap-southeast-1.pooler.supabase.com"
    encoded = pooler_url("b" * 20, host=host, password="synthetic@password")
    malformed = encoded.replace("synthetic%40password", "synthetic@password")
    assert make_url(encoded).host == host
    assert make_url(malformed).host != host
    with pytest.raises(DatabaseSafetyError, match="percent-encode") as error:
        session_pooler_project_ref(SecretStr(malformed))
    rendered = "".join(traceback.format_exception(error.value))
    assert malformed not in rendered
    assert "synthetic@password" not in rendered
    assert session_pooler_project_ref(SecretStr(encoded)) == "b" * 20


@pytest.mark.parametrize("instance", [0, 1])
@pytest.mark.parametrize("violation", ["mismatch", "same-project", "routing", "app-downgrade", "app-integration"])
def test_confirmed_hostname_variants_do_not_bypass_existing_guards(
    database_settings, pooler_url, instance, violation
):
    host = f"aws-{instance}-ap-southeast-1.pooler.supabase.com"
    changes = {"TEST_DATABASE_URL": pooler_url("b" * 20, host=host)}
    if violation == "mismatch":
        changes["TEST_DATABASE_EXPECTED_PROJECT_REF"] = "c" * 20
    elif violation == "same-project":
        changes["TEST_DATABASE_URL"] = pooler_url("a" * 20, host=host)
    elif violation == "routing":
        changes["TEST_DATABASE_URL"] += "&host=invalid.local"
    settings = database_settings(**changes)
    with pytest.raises(DatabaseSafetyError):
        if violation == "app-downgrade":
            resolve_database_target(settings, "app", "downgrade")
        elif violation == "app-integration":
            validate_test_database(settings, "app")
        else:
            validate_test_database(settings, "test")
