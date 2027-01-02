"""revoke anon and authenticated table grants

Revision ID: a8e714b05899
Revises: c31f07a4d2b8
Create Date: 2027-01-02 11:39:44.299483
"""

from typing import Sequence

from alembic import op

revision: str = "a8e714b05899"
down_revision: str | Sequence[str] | None = "c31f07a4d2b8"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Revoke Supabase API role privileges while preserving Backend postgres access."""
    op.execute(
        """
        REVOKE ALL PRIVILEGES ON TABLE
            public.users,
            public.collections,
            public.vocabularies,
            public.known_words,
            public.scan_sessions
        FROM PUBLIC, anon, authenticated;
        """
    )
    op.execute(
        """
        ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
            REVOKE ALL ON TABLES FROM anon, authenticated;
        """
    )


def downgrade() -> None:
    """Restore Supabase API role privileges on an authorized test target."""
    op.execute(
        """
        ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
            GRANT ALL ON TABLES TO anon, authenticated;
        """
    )
    op.execute(
        """
        GRANT ALL PRIVILEGES ON TABLE
            public.users,
            public.collections,
            public.vocabularies,
            public.known_words,
            public.scan_sessions
        TO anon, authenticated;
        """
    )
