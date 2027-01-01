from pydantic import BaseModel


class AuthenticatedIdentity(BaseModel):
    """Verified Clerk identity derived from a validated session JWT."""

    clerk_user_id: str
