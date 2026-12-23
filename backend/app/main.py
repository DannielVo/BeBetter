from fastapi import FastAPI

app = FastAPI(
    title="BeBetter API",
    description="Backend API for BeBetter English Learning Platform",
    version="1.0.0",
)


@app.get("/")
def root():
    return {"message": "Welcome to BeBetter API"}


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok"}
