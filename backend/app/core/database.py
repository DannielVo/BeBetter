from collections.abc import Generator
import logging

from sqlalchemy import Engine, create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class Base(DeclarativeBase):
    """Shared declarative base for SQLAlchemy ORM models."""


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


engine: Engine = create_db_engine(get_settings().DATABASE_URL.get_secret_value())

SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
    class_=Session,
)


def get_db() -> Generator[Session, None, None]:
    """Provide a transactional database session per FastAPI request."""
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def check_database_connection(target_engine: Engine | None = None) -> bool:
    """Verify database connectivity by executing SELECT 1."""
    db_engine = target_engine or engine
    try:
        with db_engine.connect() as connection:
            result = connection.execute(text("SELECT 1")).scalar()
            return result == 1
    except SQLAlchemyError:
        logger.warning("Database connectivity check failed.")
        return False
