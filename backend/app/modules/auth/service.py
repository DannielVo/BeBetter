from sqlalchemy import select, text
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from app.models import Collection, User
from app.modules.auth.schemas import AuthenticatedIdentity

DEFAULT_COLLECTION_NAME = "My Vocabulary"


def sync_user(identity: AuthenticatedIdentity, db: Session) -> User:
    """Find or provision the local User and default Collection atomically."""
    try:
        user_stmt = (
            pg_insert(User)
            .values(clerk_user_id=identity.clerk_user_id)
            .on_conflict_do_nothing(index_elements=[User.clerk_user_id])
        )
        db.execute(user_stmt)

        user = db.scalar(
            select(User).where(User.clerk_user_id == identity.clerk_user_id)
        )
        if user is None:
            raise RuntimeError("Synchronized user could not be resolved.")

        collection_stmt = (
            pg_insert(Collection)
            .values(
                user_id=user.id,
                name=DEFAULT_COLLECTION_NAME,
                description=None,
                is_default=True,
            )
            .on_conflict_do_nothing(
                index_elements=[Collection.user_id],
                index_where=text("is_default = TRUE"),
            )
        )
        db.execute(collection_stmt)

        db.commit()
        return user
    except Exception:
        db.rollback()
        raise
