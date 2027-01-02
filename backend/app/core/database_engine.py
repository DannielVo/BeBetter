"""Engine construction independent of application Settings and module startup."""

from sqlalchemy import Engine, create_engine


def create_db_engine(database_url: str) -> Engine:
    """Create a synchronous SQLAlchemy engine configured for Supabase Session Pooler."""
    return create_engine(
        database_url,
        pool_size=3,
        max_overflow=2,
        pool_timeout=30,
        pool_pre_ping=True,
        pool_recycle=1800,
    )

