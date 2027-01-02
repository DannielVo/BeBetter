from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import DateTime, String, func, text
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.base import Base

if TYPE_CHECKING:
    from app.modules.collections.models import Collection
    from app.modules.extraction.models import ScanSession
    from app.modules.vocabulary.models import KnownWord, Vocabulary


class User(Base):
    """Internal identity linked to the authoritative Clerk user ID."""

    __tablename__ = "users"

    id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    clerk_user_id: Mapped[str] = mapped_column(String(255), unique=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    collections: Mapped[list[Collection]] = relationship(
        back_populates="user", passive_deletes="all"
    )
    vocabularies: Mapped[list[Vocabulary]] = relationship(
        back_populates="user", passive_deletes="all"
    )
    known_words: Mapped[list[KnownWord]] = relationship(
        back_populates="user", passive_deletes="all"
    )
    scan_sessions: Mapped[list[ScanSession]] = relationship(
        back_populates="user", passive_deletes="all"
    )
