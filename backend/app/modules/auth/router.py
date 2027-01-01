from typing import Annotated

from fastapi import APIRouter, Depends, Response

from app.modules.auth.dependencies import get_current_identity
from app.modules.auth.schemas import AuthenticatedIdentity

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.get("/me", response_model=AuthenticatedIdentity)
def read_authenticated_identity(
    response: Response,
    identity: Annotated[AuthenticatedIdentity, Depends(get_current_identity)],
) -> AuthenticatedIdentity:
    """Return the verified Clerk identity for the current Bearer session token."""
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"
    return identity
