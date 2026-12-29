from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, String, Text
from sqlalchemy import UniqueConstraint, false, func, text
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.base import Base

if TYPE_CHECKING:
    from app.modules.auth.models import User
    from app.modules.vocabulary.models import Vocabulary


class Collection(Base):
    """User-owned collection with at most one default collection per user."""

    __tablename__ = "collections"
    __table_args__ = (
        UniqueConstraint("user_id", "id"),
        Index(
            "uq_collections_default_user",
            "user_id",
            unique=True,
            postgresql_where=text("is_default = TRUE"),
        ),
    )

    id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    user_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("public.users.id", ondelete="CASCADE")
    )
    name: Mapped[str] = mapped_column(String(100))
    description: Mapped[str | None] = mapped_column(Text)
    is_default: Mapped[bool] = mapped_column(Boolean, server_default=false())
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    user: Mapped[User] = relationship(back_populates="collections")
    # Only collection_id is writable here; user_id is controlled by User ownership.
    vocabularies: Mapped[list[Vocabulary]] = relationship(
        back_populates="collection",
        primaryjoin=(
            "and_(Collection.user_id == Vocabulary.user_id, "
            "Collection.id == foreign(Vocabulary.collection_id))"
        ),
        passive_deletes="all",
    )
