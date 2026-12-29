"""Create the five approved database-foundation tables.

Revision ID: c31f07a4d2b8
Revises: None
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "c31f07a4d2b8"
down_revision: str | None = None
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    """Create the approved schema in dependency order."""
    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("clerk_user_id", sa.String(255), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False,
                  server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False,
                  server_default=sa.text("now()")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_users")),
        sa.UniqueConstraint("clerk_user_id", name=op.f("uq_users_clerk_user_id")),
        schema="public",
    )
    op.create_table(
        "collections",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("is_default", sa.Boolean(), nullable=False,
                  server_default=sa.text("false")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False,
                  server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False,
                  server_default=sa.text("now()")),
        sa.ForeignKeyConstraint(
            ["user_id"], ["public.users.id"],
            name=op.f("fk_collections_user_id_users"), ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_collections")),
        sa.UniqueConstraint("user_id", "id", name=op.f("uq_collections_user_id_id")),
        schema="public",
    )
    op.create_index(
        "uq_collections_default_user", "collections", ["user_id"],
        unique=True, schema="public", postgresql_where=sa.text("is_default = TRUE"),
    )
    op.create_table(
        "scan_sessions",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("source_type", sa.String(20), nullable=False),
        sa.Column("extracted_text", sa.Text(), nullable=False),
        sa.Column("candidates", postgresql.JSONB(none_as_null=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False,
                  server_default=sa.text("now()")),
        sa.CheckConstraint(
            "source_type IN ('image', 'text')", name=op.f("ck_scan_sessions_source_type"),
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["public.users.id"],
            name=op.f("fk_scan_sessions_user_id_users"), ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_scan_sessions")),
        sa.UniqueConstraint("user_id", "id", name=op.f("uq_scan_sessions_user_id_id")),
        schema="public",
    )
    op.create_table(
        "known_words",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("lemma", sa.Text(), nullable=False),
        sa.Column("normalized_lemma", sa.Text(), nullable=False),
        sa.Column("part_of_speech", sa.String(30), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False,
                  server_default=sa.text("now()")),
        sa.ForeignKeyConstraint(
            ["user_id"], ["public.users.id"],
            name=op.f("fk_known_words_user_id_users"), ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_known_words")),
        sa.UniqueConstraint(
            "user_id", "normalized_lemma", "part_of_speech",
            name=op.f("uq_known_words_user_id_normalized_lemma_part_of_speech"),
        ),
        schema="public",
    )
    op.create_table(
        "vocabularies",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("collection_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("source_scan_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("word", sa.Text(), nullable=False),
        sa.Column("lemma", sa.Text(), nullable=False),
        sa.Column("normalized_lemma", sa.Text(), nullable=False),
        sa.Column("part_of_speech", sa.String(30), nullable=False),
        sa.Column("meaning_vi", sa.Text(), nullable=False),
        sa.Column("example_sentence", sa.Text(), nullable=True),
        sa.Column("source_type", sa.String(20), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False,
                  server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False,
                  server_default=sa.text("now()")),
        sa.CheckConstraint(
            "source_type IN ('manual', 'image', 'text')",
            name=op.f("ck_vocabularies_source_type"),
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["public.users.id"],
            name=op.f("fk_vocabularies_user_id_users"), ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["user_id", "collection_id"],
            ["public.collections.user_id", "public.collections.id"],
            name=op.f("fk_vocabularies_user_id_collection_id_collections"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["user_id", "source_scan_id"],
            ["public.scan_sessions.user_id", "public.scan_sessions.id"],
            name=op.f("fk_vocabularies_user_id_source_scan_id_scan_sessions"),
            ondelete="SET NULL (source_scan_id)",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_vocabularies")),
        sa.UniqueConstraint(
            "user_id", "normalized_lemma", "part_of_speech",
            name=op.f("uq_vocabularies_user_id_normalized_lemma_part_of_speech"),
        ),
        schema="public",
    )
    op.create_index(
        "ix_vocabularies_user_id_collection_id", "vocabularies",
        ["user_id", "collection_id"], unique=False, schema="public",
    )
    op.create_index(
        "ix_vocabularies_user_id_source_scan_id", "vocabularies",
        ["user_id", "source_scan_id"], unique=False, schema="public",
    )


def downgrade() -> None:
    """Remove only owned objects in reverse dependency order."""
    op.drop_index("ix_vocabularies_user_id_source_scan_id",
                  table_name="vocabularies", schema="public")
    op.drop_index("ix_vocabularies_user_id_collection_id",
                  table_name="vocabularies", schema="public")
    op.drop_table("vocabularies", schema="public")
    op.drop_table("known_words", schema="public")
    op.drop_table("scan_sessions", schema="public")
    op.drop_index("uq_collections_default_user",
                  table_name="collections", schema="public")
    op.drop_table("collections", schema="public")
    op.drop_table("users", schema="public")
