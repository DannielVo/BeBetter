from datetime import datetime, timezone
import importlib
import io
import json
import sys
import time
from pathlib import Path
from unittest.mock import MagicMock
from urllib.error import URLError
from uuid import uuid4

from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
import jwt
from jwt.algorithms import RSAAlgorithm
from pydantic import ValidationError
import pytest
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.orm import Session

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core import config  # noqa: E402
from app.models import User  # noqa: E402
from app.modules.auth import jwt as auth_jwt  # noqa: E402

DUMMY_DATABASE_URL = (
    "postgresql+psycopg://dummy_user:dummy_secret_pass@dummy.host.local:5432/dummy_db"
    "?sslmode=require"
)
TEST_ISSUER = "https://example.clerk.accounts.dev"
TEST_JWKS_URL = "https://example.clerk.accounts.dev/.well-known/jwks.json"
TEST_ORIGIN = "http://localhost:3000"


def _generate_rsa_keypair(kid: str):
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_jwk = json.loads(RSAAlgorithm.to_jwk(private_key.public_key()))
    public_jwk["kid"] = kid
    public_jwk["use"] = "sig"
    public_jwk["alg"] = "RS256"
    return private_key, public_jwk


def _make_token(
    private_key,
    *,
    kid: str = "key-1",
    alg: str = "RS256",
    overrides: dict | None = None,
    omit_claims: tuple[str, ...] = (),
) -> str:
    now = int(time.time())
    payload: dict = {
        "sub": "user_2abc123xyz",
        "iss": TEST_ISSUER,
        "azp": TEST_ORIGIN,
        "iat": now - 10,
        "nbf": now - 10,
        "exp": now + 300,
        "sts": "active",
    }
    if overrides:
        payload.update(overrides)
    for claim in omit_claims:
        payload.pop(claim, None)
    return jwt.encode(payload, private_key, algorithm=alg, headers={"kid": kid})


class _FakeHTTPResponse:
    def __init__(self, payload: dict):
        self._buf = io.BytesIO(json.dumps(payload).encode("utf-8"))

    def read(self, *args):
        return self._buf.read(*args)

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False


@pytest.fixture(autouse=True)
def isolated_auth_env(monkeypatch: pytest.MonkeyPatch):
    for key in (
        "APP_NAME",
        "APP_ENV",
        "DATABASE_URL",
        "CLERK_ISSUER",
        "CLERK_JWKS_URL",
        "CLERK_AUTHORIZED_PARTIES",
        "CLERK_AUDIENCE",
        "CORS_ALLOWED_ORIGINS",
    ):
        monkeypatch.delenv(key, raising=False)
    config.get_settings.cache_clear()
    auth_jwt.get_jwk_client.cache_clear()
    yield
    config.get_settings.cache_clear()
    auth_jwt.get_jwk_client.cache_clear()


@pytest.fixture
def clerk_settings(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> config.Settings:
    empty_env = tmp_path / "empty.env"
    empty_env.write_text("", encoding="utf-8")
    monkeypatch.setitem(config.Settings.model_config, "env_file", empty_env)
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DATABASE_URL", DUMMY_DATABASE_URL)
    monkeypatch.setenv("CLERK_ISSUER", TEST_ISSUER)
    monkeypatch.setenv("CLERK_JWKS_URL", TEST_JWKS_URL)
    monkeypatch.setenv("CLERK_AUTHORIZED_PARTIES", json.dumps([TEST_ORIGIN]))
    monkeypatch.setenv("CORS_ALLOWED_ORIGINS", json.dumps([TEST_ORIGIN]))
    return config.get_settings()


@pytest.fixture
def rsa_keys():
    priv1, jwk1 = _generate_rsa_keypair("key-1")
    priv2, jwk2 = _generate_rsa_keypair("key-2")
    return {
        "priv1": priv1,
        "jwk1": jwk1,
        "priv2": priv2,
        "jwk2": jwk2,
    }


@pytest.fixture
def mock_jwks_transport(monkeypatch: pytest.MonkeyPatch, rsa_keys):
    state = {"keys": [rsa_keys["jwk1"]], "calls": 0, "error": None}

    class _FakeOpener:
        def open(self, _request, timeout=5):
            state["calls"] += 1
            if state["error"] is not None:
                raise state["error"]
            return _FakeHTTPResponse({"keys": state["keys"]})

    monkeypatch.setattr("urllib.request.build_opener", lambda *handlers: _FakeOpener())
    return state


@pytest.fixture
def auth_client(clerk_settings, monkeypatch: pytest.MonkeyPatch):
    for mod_name in (
        "app.core.database",
        "app.modules.auth.dependencies",
        "app.modules.auth.router",
        "app.main",
    ):
        if mod_name in sys.modules:
            importlib.reload(sys.modules[mod_name])

    db_mod = importlib.import_module("app.core.database")
    main_mod = importlib.import_module("app.main")

    with TestClient(main_mod.app) as client:
        yield client, main_mod, db_mod.get_db

    main_mod.app.dependency_overrides.clear()
    main_mod.engine.dispose()


def test_valid_jwt_returns_verified_identity(clerk_settings, rsa_keys, mock_jwks_transport):
    token = _make_token(rsa_keys["priv1"], kid="key-1")

    identity = auth_jwt.verify_clerk_jwt(token, clerk_settings)

    assert identity == "user_2abc123xyz"
    assert mock_jwks_transport["calls"] == 1


def test_valid_jwt_within_clock_skew_leeway(clerk_settings, rsa_keys, mock_jwks_transport):
    now = int(time.time())
    token = _make_token(
        rsa_keys["priv1"],
        overrides={"exp": now - 2, "nbf": now + 2, "iat": now + 2},
    )

    assert auth_jwt.verify_clerk_jwt(token, clerk_settings) == "user_2abc123xyz"


def test_invalid_signature_rejected(clerk_settings, rsa_keys, mock_jwks_transport):
    # Signed with priv2 while JWKS only contains jwk1 under kid key-1
    forged_token = _make_token(rsa_keys["priv2"], kid="key-1")

    with pytest.raises(auth_jwt.InvalidAuthTokenError):
        auth_jwt.verify_clerk_jwt(forged_token, clerk_settings)


@pytest.mark.parametrize(
    "bad_token_builder",
    [
        lambda keys: jwt.encode(
            {
                "sub": "user_1",
                "iss": TEST_ISSUER,
                "azp": TEST_ORIGIN,
                "iat": int(time.time()),
                "exp": int(time.time()) + 300,
            },
            "shared-secret",
            algorithm="HS256",
            headers={"kid": "key-1"},
        ),
        lambda keys: jwt.encode(
            {
                "sub": "user_1",
                "iss": TEST_ISSUER,
                "azp": TEST_ORIGIN,
                "iat": int(time.time()),
                "exp": int(time.time()) + 300,
            },
            None,
            algorithm="none",
            headers={"kid": "key-1"},
        ),
        lambda keys: _make_token(keys["priv1"], kid="unknown-kid"),
    ],
)
def test_unsupported_alg_and_unknown_kid_rejected(
    clerk_settings, rsa_keys, mock_jwks_transport, bad_token_builder
):
    token = bad_token_builder(rsa_keys)

    with pytest.raises(auth_jwt.InvalidAuthTokenError):
        auth_jwt.verify_clerk_jwt(token, clerk_settings)


@pytest.mark.parametrize(
    "claim_overrides,omit_claims",
    [
        ({"exp": int(time.time()) - 30}, ()),
        ({"nbf": int(time.time()) + 30}, ()),
        ({"iat": int(time.time()) + 30}, ()),
        ({"iss": "https://other.clerk.accounts.dev"}, ()),
        ({"sub": ""}, ()),
        ({"sub": "   "}, ()),
        ({"azp": "https://evil.example.com"}, ()),
        ({"sts": "pending"}, ()),
        ({"sts": "revoked"}, ()),
        ({"aud": "unexpected-audience"}, ()),
        ({}, ("exp",)),
        ({}, ("sub",)),
        ({}, ("azp",)),
        ({}, ("iat",)),
    ],
)
def test_invalid_claims_and_incomplete_session_rejected(
    clerk_settings, rsa_keys, mock_jwks_transport, claim_overrides, omit_claims
):
    token = _make_token(
        rsa_keys["priv1"],
        overrides=claim_overrides,
        omit_claims=omit_claims,
    )

    with pytest.raises(auth_jwt.InvalidAuthTokenError):
        auth_jwt.verify_clerk_jwt(token, clerk_settings)


def test_jwks_caching_and_key_rotation(
    clerk_settings, rsa_keys, mock_jwks_transport, monkeypatch: pytest.MonkeyPatch
):
    token1 = _make_token(rsa_keys["priv1"], kid="key-1")
    assert auth_jwt.verify_clerk_jwt(token1, clerk_settings) == "user_2abc123xyz"
    assert auth_jwt.verify_clerk_jwt(token1, clerk_settings) == "user_2abc123xyz"
    assert mock_jwks_transport["calls"] == 1

    # Simulate key rotation after cooldown period expires
    mock_jwks_transport["keys"] = [rsa_keys["jwk2"]]
    client = auth_jwt.get_jwk_client(TEST_JWKS_URL)
    monkeypatch.setattr(client, "cooldown_duration", 0)

    token2 = _make_token(rsa_keys["priv2"], kid="key-2")
    assert auth_jwt.verify_clerk_jwt(token2, clerk_settings) == "user_2abc123xyz"
    assert mock_jwks_transport["calls"] == 2


@pytest.mark.parametrize("method", ["GET", "POST"])
def test_jwks_outage_returns_http_503(
    auth_client, rsa_keys, mock_jwks_transport, method
):
    client, main_mod, get_db_dep = auth_client
    mock_db = MagicMock(spec=Session)
    main_mod.app.dependency_overrides[get_db_dep] = lambda: mock_db
    mock_jwks_transport["error"] = URLError("connection timed out")
    token = _make_token(rsa_keys["priv1"], kid="key-1")

    try:
        response = client.request(
            method,
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
    finally:
        main_mod.app.dependency_overrides.clear()

    assert response.status_code == 503
    assert response.json() == {
        "detail": "Authentication service is temporarily unavailable"
    }
    assert token not in response.text
    mock_db.execute.assert_not_called()
    mock_db.scalar.assert_not_called()


@pytest.mark.parametrize("method", ["GET", "POST"])
@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"Authorization": ""},
        {"Authorization": "Basic dXNlcjpwYXNz"},
        {"Authorization": "Bearer "},
        {"Authorization": "Bearer not-a-jwt"},
    ],
)
def test_missing_or_malformed_bearer_returns_401(
    auth_client, mock_jwks_transport, method, headers
):
    client, main_mod, get_db_dep = auth_client
    mock_db = MagicMock(spec=Session)
    main_mod.app.dependency_overrides[get_db_dep] = lambda: mock_db

    try:
        response = client.request(method, "/api/v1/auth/me", headers=headers)
    finally:
        main_mod.app.dependency_overrides.clear()

    assert response.status_code == 401
    assert response.headers.get("www-authenticate") == "Bearer"
    assert response.json() == {"detail": "Invalid or missing authentication token"}
    mock_db.execute.assert_not_called()
    mock_db.scalar.assert_not_called()


def test_post_auth_me_synchronizes_and_returns_user_response(
    auth_client, rsa_keys, mock_jwks_transport, monkeypatch: pytest.MonkeyPatch
):
    client, main_mod, get_db_dep = auth_client
    now = datetime.now(timezone.utc)
    user_id = uuid4()
    provisioned_user = User(
        id=user_id,
        clerk_user_id="user_2abc123xyz",
        created_at=now,
        updated_at=now,
    )
    mock_db = MagicMock(spec=Session)
    main_mod.app.dependency_overrides[get_db_dep] = lambda: mock_db

    from app.modules.auth import router as auth_router

    sync_mock = MagicMock(return_value=provisioned_user)
    monkeypatch.setattr(auth_router, "sync_user", sync_mock)

    token = _make_token(rsa_keys["priv1"], kid="key-1")
    try:
        response = client.post(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
    finally:
        main_mod.app.dependency_overrides.clear()

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == str(user_id)
    assert body["clerk_user_id"] == "user_2abc123xyz"
    assert set(body.keys()) == {"id", "clerk_user_id", "created_at", "updated_at"}
    assert response.headers.get("cache-control") == "no-store"
    assert response.headers.get("pragma") == "no-cache"
    sync_mock.assert_called_once()


def test_get_auth_me_returns_existing_user_and_openapi(
    auth_client, rsa_keys, mock_jwks_transport
):
    client, main_mod, get_db_dep = auth_client
    now = datetime.now(timezone.utc)
    user_id = uuid4()
    existing_user = User(
        id=user_id,
        clerk_user_id="user_2abc123xyz",
        created_at=now,
        updated_at=now,
    )
    mock_db = MagicMock(spec=Session)
    mock_db.scalar.return_value = existing_user
    main_mod.app.dependency_overrides[get_db_dep] = lambda: mock_db

    token = _make_token(rsa_keys["priv1"], kid="key-1")
    try:
        response = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
    finally:
        main_mod.app.dependency_overrides.clear()

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == str(user_id)
    assert body["clerk_user_id"] == "user_2abc123xyz"
    assert set(body.keys()) == {"id", "clerk_user_id", "created_at", "updated_at"}
    assert response.headers.get("cache-control") == "no-store"
    assert response.headers.get("pragma") == "no-cache"
    mock_db.execute.assert_not_called()
    mock_db.commit.assert_not_called()

    openapi = client.get("/openapi.json").json()
    auth_me_paths = openapi["paths"]["/api/v1/auth/me"]
    assert "get" in auth_me_paths
    assert "post" in auth_me_paths
    assert "HTTPBearer" in openapi["components"]["securitySchemes"]


def test_get_auth_me_returns_409_when_unprovisioned(
    auth_client, rsa_keys, mock_jwks_transport
):
    client, main_mod, get_db_dep = auth_client
    mock_db = MagicMock(spec=Session)
    mock_db.scalar.return_value = None
    main_mod.app.dependency_overrides[get_db_dep] = lambda: mock_db

    token = _make_token(rsa_keys["priv1"], kid="key-1")
    try:
        response = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
    finally:
        main_mod.app.dependency_overrides.clear()

    assert response.status_code == 409
    assert response.json() == {"detail": "User synchronization required"}
    mock_db.execute.assert_not_called()
    mock_db.commit.assert_not_called()


@pytest.mark.parametrize("method", ["GET", "POST"])
@pytest.mark.parametrize(
    "db_error,expected_status,expected_detail",
    [
        (
            OperationalError("SELECT 1", {}, Exception("db down secret_url")),
            503,
            "Database service is temporarily unavailable",
        ),
        (
            IntegrityError("INSERT", {}, Exception("unexpected constraint")),
            500,
            "Internal server error",
        ),
    ],
)
def test_auth_me_database_errors_return_safe_responses(
    auth_client,
    rsa_keys,
    mock_jwks_transport,
    method,
    db_error,
    expected_status,
    expected_detail,
):
    client, main_mod, get_db_dep = auth_client
    mock_db = MagicMock(spec=Session)
    if method == "GET":
        mock_db.scalar.side_effect = db_error
    else:
        mock_db.execute.side_effect = db_error
    main_mod.app.dependency_overrides[get_db_dep] = lambda: mock_db

    token = _make_token(rsa_keys["priv1"], kid="key-1")
    try:
        response = client.request(
            method,
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
    finally:
        main_mod.app.dependency_overrides.clear()

    assert response.status_code == expected_status
    assert response.json() == {"detail": expected_detail}
    assert "secret_url" not in response.text
    assert token not in response.text
    mock_db.rollback.assert_called()


@pytest.mark.parametrize("method", ["GET", "POST"])
def test_cors_permits_configured_origin_and_blocks_unauthorized(auth_client, method):
    client, _, _ = auth_client

    allowed = client.options(
        "/api/v1/auth/me",
        headers={
            "Origin": TEST_ORIGIN,
            "Access-Control-Request-Method": method,
            "Access-Control-Request-Headers": "Authorization,Content-Type",
        },
    )
    assert allowed.status_code == 200
    assert allowed.headers.get("access-control-allow-origin") == TEST_ORIGIN
    assert allowed.headers.get("access-control-allow-credentials") != "true"

    blocked = client.options(
        "/api/v1/auth/me",
        headers={
            "Origin": "https://unauthorized.example.com",
            "Access-Control-Request-Method": method,
            "Access-Control-Request-Headers": "Authorization",
        },
    )
    assert "access-control-allow-origin" not in blocked.headers


def test_settings_compatibility_and_clerk_validation():
    # Database-only Settings consumers remain valid without Clerk variables
    db_only = config.Settings(_env_file=None, DATABASE_URL=DUMMY_DATABASE_URL)
    assert db_only.CLERK_ISSUER is None
    with pytest.raises(ValueError):
        db_only.require_clerk_config()

    # Invalid Clerk/CORS values fail fast
    with pytest.raises(ValidationError):
        config.Settings(
            _env_file=None,
            DATABASE_URL=DUMMY_DATABASE_URL,
            CLERK_ISSUER="http://insecure.clerk.accounts.dev",
        )
    with pytest.raises(ValidationError):
        config.Settings(
            _env_file=None,
            DATABASE_URL=DUMMY_DATABASE_URL,
            CLERK_JWKS_URL="https://your-instance.clerk.accounts.dev/.well-known/jwks.json",
        )
    with pytest.raises(ValidationError):
        config.Settings(
            _env_file=None,
            DATABASE_URL=DUMMY_DATABASE_URL,
            CORS_ALLOWED_ORIGINS=["*"] ,
        )
