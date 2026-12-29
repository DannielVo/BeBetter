from collections.abc import Generator
import logging

from sqlalchemy import Engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.core.base import Base as Base
from app.core.config import get_settings
from app.core.database_engine import create_db_engine as create_db_engine

logger = logging.getLogger(__name__)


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
