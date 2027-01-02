import logging
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.exc import InterfaceError, OperationalError, SQLAlchemyError
from sqlalchemy.exc import TimeoutError as SATimeoutError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import User
from app.modules.auth.dependencies import get_current_identity, get_current_user
from app.modules.auth.schemas import AuthenticatedIdentity, UserResponse
from app.modules.auth.service import sync_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _set_no_cache_headers(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"


@router.post("/me", response_model=UserResponse)
def synchronize_authenticated_user(
    response: Response,
    identity: Annotated[AuthenticatedIdentity, Depends(get_current_identity)],
    db: Annotated[Session, Depends(get_db)],
) -> UserResponse:
    """Provision or synchronize the current authenticated user and default collection."""
    try:
        user = sync_user(identity, db)
    except (OperationalError, InterfaceError, SATimeoutError) as exc:
        logger.warning("Database unavailable during user synchronization.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is temporarily unavailable",
        ) from exc
    except SQLAlchemyError as exc:
        logger.error("Unexpected database error during user synchronization.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error",
        ) from exc

    _set_no_cache_headers(response)
    return UserResponse.model_validate(user)


@router.get("/me", response_model=UserResponse)
def read_authenticated_user(
    response: Response,
    current_user: Annotated[User, Depends(get_current_user)],
) -> UserResponse:
    """Return the provisioned local user for the current Bearer session token."""
    _set_no_cache_headers(response)
    return UserResponse.model_validate(current_user)
