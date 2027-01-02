from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, String, Text
from sqlalchemy import UniqueConstraint, func, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.base import Base

if TYPE_CHECKING:
    from app.modules.auth.models import User
    from app.modules.vocabulary.models import Vocabulary


class ScanSession(Base):
    """Validated scan content and candidates, independent of saved vocabulary."""

    __tablename__ = "scan_sessions"
    __table_args__ = (
        UniqueConstraint("user_id", "id"),
        CheckConstraint("source_type IN ('image', 'text')", name="source_type"),
    )

    id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    user_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("public.users.id", ondelete="CASCADE")
    )
    source_type: Mapped[str] = mapped_column(String(20))
    extracted_text: Mapped[str] = mapped_column(Text)
    candidates: Mapped[list[dict[str, str]]] = mapped_column(JSONB(none_as_null=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    user: Mapped[User] = relationship(back_populates="scan_sessions")
    # Preserve ownership while synchronizing only the optional source reference.
    vocabularies: Mapped[list[Vocabulary]] = relationship(
        back_populates="source_scan",
        primaryjoin=(
            "and_(ScanSession.user_id == Vocabulary.user_id, "
            "ScanSession.id == foreign(Vocabulary.source_scan_id))"
        ),
        passive_deletes="all",
    )
