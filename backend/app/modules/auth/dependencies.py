import logging
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.exc import InterfaceError, OperationalError, SQLAlchemyError
from sqlalchemy.exc import TimeoutError as SATimeoutError
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.models import User
from app.modules.auth.jwt import (
    AuthConfigurationError,
    InvalidAuthTokenError,
    JWKSUnavailableError,
    verify_clerk_jwt,
)
from app.modules.auth.schemas import AuthenticatedIdentity

logger = logging.getLogger(__name__)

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


def get_current_user(
    identity: Annotated[AuthenticatedIdentity, Depends(get_current_identity)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    """Retrieve the provisioned local User for the verified identity without writes."""
    try:
        user = db.scalar(
            select(User).where(User.clerk_user_id == identity.clerk_user_id)
        )
    except (OperationalError, InterfaceError, SATimeoutError) as exc:
        db.rollback()
        logger.warning("Database unavailable during user authentication lookup.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is temporarily unavailable",
        ) from exc
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Unexpected database error during user authentication lookup.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error",
        ) from exc

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="User synchronization required",
        )

    return user
