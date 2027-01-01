from functools import lru_cache
import json
import logging
from typing import Any

import jwt
from jwt import PyJWKClient
from jwt.exceptions import (
    InvalidKeyError,
    PyJWKClientConnectionError,
    PyJWKClientError,
    PyJWKSetError,
    PyJWTError,
)

from app.core.config import ClerkConfig, Settings

logger = logging.getLogger(__name__)

ALLOWED_JWT_ALGORITHM = "RS256"
JWKS_CACHE_LIFESPAN_SECONDS = 300
JWKS_REQUEST_TIMEOUT_SECONDS = 5
JWT_CLOCK_SKEW_LEEWAY_SECONDS = 5
MAX_CLERK_USER_ID_LENGTH = 255


class AuthConfigurationError(Exception):
    """Raised when required Clerk verification settings are missing."""


class InvalidAuthTokenError(Exception):
    """Raised when a Bearer JWT is malformed, invalid, expired, or incomplete."""


class JWKSUnavailableError(Exception):
    """Raised when Clerk JWKS cannot be retrieved or parsed."""


@lru_cache(maxsize=4)
def get_jwk_client(jwks_url: str) -> PyJWKClient:
    """Return a cached PyJWKClient configured for the trusted JWKS endpoint."""
    return PyJWKClient(
        uri=jwks_url,
        cache_jwk_set=True,
        lifespan=JWKS_CACHE_LIFESPAN_SECONDS,
        timeout=JWKS_REQUEST_TIMEOUT_SECONDS,
    )


def _load_clerk_config(settings: Settings) -> ClerkConfig:
    try:
        return settings.require_clerk_config()
    except ValueError as exc:
        logger.error("Clerk authentication configuration is incomplete.")
        raise AuthConfigurationError(
            "Authentication service configuration is unavailable."
        ) from exc


def _extract_verified_header(token: str) -> str:
    """Validate unverified JWT structure, fixed RS256 algorithm, and key ID."""
    cleaned = token.strip()
    if not cleaned or cleaned.count(".") != 2:
        raise InvalidAuthTokenError("Invalid or missing authentication token")

    try:
        header = jwt.get_unverified_header(cleaned)
    except PyJWTError as exc:
        raise InvalidAuthTokenError("Invalid or missing authentication token") from exc

    if header.get("alg") != ALLOWED_JWT_ALGORITHM:
        raise InvalidAuthTokenError("Invalid or missing authentication token")

    kid = header.get("kid")
    if not isinstance(kid, str) or not kid.strip():
        raise InvalidAuthTokenError("Invalid or missing authentication token")

    return kid.strip()


def _fetch_signing_key(jwks_url: str, kid: str) -> Any:
    """Retrieve the signing key for the given kid, distinguishing JWKS outages."""
    client = get_jwk_client(jwks_url)
    try:
        return client.get_signing_key(kid)
    except (PyJWKClientConnectionError, PyJWKSetError, json.JSONDecodeError) as exc:
        logger.warning("Clerk JWKS retrieval failed.")
        raise JWKSUnavailableError("Authentication service temporarily unavailable.") from exc
    except PyJWKClientError as exc:
        message = str(exc)
        if "The JWKS endpoint did not" in message:
            logger.warning("Clerk JWKS endpoint returned an unusable payload.")
            raise JWKSUnavailableError(
                "Authentication service temporarily unavailable."
            ) from exc
        raise InvalidAuthTokenError("Invalid or missing authentication token") from exc
    except InvalidKeyError as exc:
        raise InvalidAuthTokenError("Invalid or missing authentication token") from exc


def verify_clerk_jwt(token: str, settings: Settings) -> str:
    """Verify a Clerk session JWT and return the authenticated clerk_user_id."""
    clerk_config = _load_clerk_config(settings)
    kid = _extract_verified_header(token)
    signing_key = _fetch_signing_key(clerk_config.jwks_url, kid)

    decode_kwargs: dict[str, Any] = {
        "jwt": token.strip(),
        "key": signing_key.key,
        "algorithms": [ALLOWED_JWT_ALGORITHM],
        "issuer": clerk_config.issuer,
        "leeway": JWT_CLOCK_SKEW_LEEWAY_SECONDS,
        "options": {
            "require": ["sub", "exp", "iat", "iss", "azp"],
            "verify_signature": True,
            "verify_exp": True,
            "verify_nbf": True,
            "verify_iat": True,
            "verify_iss": True,
            "verify_aud": True,
            "verify_sub": True,
        },
    }
    if clerk_config.audience is not None:
        decode_kwargs["audience"] = clerk_config.audience

    try:
        payload = jwt.decode(**decode_kwargs)
    except (PyJWTError, InvalidKeyError) as exc:
        raise InvalidAuthTokenError("Invalid or missing authentication token") from exc

    sub = payload.get("sub")
    if (
        not isinstance(sub, str)
        or not sub.strip()
        or len(sub.strip()) > MAX_CLERK_USER_ID_LENGTH
    ):
        raise InvalidAuthTokenError("Invalid or missing authentication token")

    azp = payload.get("azp")
    if not isinstance(azp, str) or azp not in clerk_config.authorized_parties:
        raise InvalidAuthTokenError("Invalid or missing authentication token")

    if "sts" in payload and payload["sts"] != "active":
        raise InvalidAuthTokenError("Invalid or missing authentication token")

    return sub.strip()
