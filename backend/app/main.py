from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.core.config import get_settings
from app.core.database import engine


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    """Validate configuration on startup and dispose database engine on shutdown."""
    get_settings()
    try:
        yield
    finally:
        engine.dispose()


app = FastAPI(
    title="BeBetter API",
    description="Backend API for BeBetter English Learning Platform",
    version="1.0.0",
    lifespan=lifespan,
)


@app.get("/")
def root():
    return {"message": "Welcome to BeBetter API"}


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok"}
