from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class AuthenticatedIdentity(BaseModel):
    """Verified Clerk identity derived from a validated session JWT."""

    clerk_user_id: str


class UserResponse(BaseModel):
    """Synchronized local user representation returned by auth endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    clerk_user_id: str
    created_at: datetime
    updated_at: datetime
