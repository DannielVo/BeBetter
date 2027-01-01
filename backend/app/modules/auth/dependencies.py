from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings, get_settings
from app.modules.auth.jwt import (
    AuthConfigurationError,
    InvalidAuthTokenError,
    JWKSUnavailableError,
    verify_clerk_jwt,
)
from app.modules.auth.schemas import AuthenticatedIdentity

bearer_scheme = HTTPBearer(auto_error=False)


def _unauthorized_error() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or missing authentication token",
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_identity(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> AuthenticatedIdentity:
    """Validate the incoming Bearer JWT and return the verified Clerk identity."""
    if (
        credentials is None
        or credentials.scheme.lower() != "bearer"
        or not credentials.credentials.strip()
    ):
        raise _unauthorized_error()

    try:
        clerk_user_id = verify_clerk_jwt(credentials.credentials, settings)
    except InvalidAuthTokenError as exc:
        raise _unauthorized_error() from exc
    except (JWKSUnavailableError, AuthConfigurationError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service is temporarily unavailable",
        ) from exc

    return AuthenticatedIdentity(clerk_user_id=clerk_user_id)
