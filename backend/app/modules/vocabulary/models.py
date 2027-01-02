from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, ForeignKeyConstraint
from sqlalchemy import Index, String, Text, UniqueConstraint, func, text
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.base import Base

if TYPE_CHECKING:
    from app.modules.auth.models import User
    from app.modules.collections.models import Collection
    from app.modules.extraction.models import ScanSession


class Vocabulary(Base):
    """Confirmed vocabulary with database-enforced collection and scan ownership."""

    __tablename__ = "vocabularies"
    __table_args__ = (
        ForeignKeyConstraint(
            ["user_id", "collection_id"],
            ["public.collections.user_id", "public.collections.id"],
            ondelete="CASCADE",
        ),
        ForeignKeyConstraint(
            ["user_id", "source_scan_id"],
            ["public.scan_sessions.user_id", "public.scan_sessions.id"],
            ondelete="SET NULL (source_scan_id)",
        ),
        UniqueConstraint("user_id", "normalized_lemma", "part_of_speech"),
        CheckConstraint(
            "source_type IN ('manual', 'image', 'text')", name="source_type"
        ),
        Index(None, "user_id", "collection_id"),
        Index(None, "user_id", "source_scan_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    user_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("public.users.id", ondelete="CASCADE")
    )
    collection_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True))
    source_scan_id: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True))
    word: Mapped[str] = mapped_column(Text)
    lemma: Mapped[str] = mapped_column(Text)
    normalized_lemma: Mapped[str] = mapped_column(Text)
    part_of_speech: Mapped[str] = mapped_column(String(30))
    meaning_vi: Mapped[str] = mapped_column(Text)
    example_sentence: Mapped[str | None] = mapped_column(Text)
    source_type: Mapped[str] = mapped_column(String(20))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    user: Mapped[User] = relationship(back_populates="vocabularies")
    collection: Mapped[Collection] = relationship(
        back_populates="vocabularies",
        primaryjoin=(
            "and_(Vocabulary.user_id == Collection.user_id, "
            "foreign(Vocabulary.collection_id) == Collection.id)"
        ),
    )
    source_scan: Mapped[ScanSession | None] = relationship(
        back_populates="vocabularies",
        primaryjoin=(
            "and_(Vocabulary.user_id == ScanSession.user_id, "
            "foreign(Vocabulary.source_scan_id) == ScanSession.id)"
        ),
    )


class KnownWord(Base):
    """An explicitly known word without deleting an existing saved vocabulary."""

    __tablename__ = "known_words"
    __table_args__ = (
        UniqueConstraint("user_id", "normalized_lemma", "part_of_speech"),
    )

    id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    user_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("public.users.id", ondelete="CASCADE")
    )
    lemma: Mapped[str] = mapped_column(Text)
    normalized_lemma: Mapped[str] = mapped_column(Text)
    part_of_speech: Mapped[str] = mapped_column(String(30))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    user: Mapped[User] = relationship(back_populates="known_words")
