# Database & Authentication — Backend Technical Decisions

## Dependencies

- SQLAlchemy: >=2.0,<2.1
- Psycopg: psycopg[binary]>=3.2,<4.0
- Alembic: 1.20.x
- PyJWT: PyJWT[crypto]>=2.9,<3.0
- Pytest: >=8.0,<9.0

## Database Access

- SQLAlchemy Mode: Synchronous
- Engine: create_engine
- ORM Base: DeclarativeBase (shared `app.core.base.Base`)
- Session Factory: sessionmaker (`expire_on_commit=False`)
- Dependency Injection: FastAPI Depends (`get_db()`)
- Transaction Management: Explicit Commit
- Exception Handling: Rollback and Raise
- Session Cleanup: Always Close
- Database Access Boundary: Backend-only via FastAPI + SQLAlchemy; no direct Frontend DB access

## Connection Pooling

- Connection Method: Supabase Session Pooler
- Connection Port: 5432
- pool_size: 3
- max_overflow: 2
- pool_timeout: 30
- pool_pre_ping: True
- pool_recycle: 1800
- Maximum Connections per Worker: 5
- SSL Mode: Require

## Configuration Management

- Library: Pydantic Settings
- Configuration Pattern: Centralized (`backend/app/core/config.py`)
- Environment Loading: Absolute Path (`backend/.env`)
- Environment Priority: OS Environment > .env
- Database Variables: `DATABASE_URL` (Application DB), `TEST_DATABASE_URL` (optional Test DB), `DATABASE_EXPECTED_PROJECT_REF`, `TEST_DATABASE_EXPECTED_PROJECT_REF`
- Database Secret Type: SecretStr
- Configuration Validation: Fail Fast
- URL Validation: SQLAlchemy URL Parser
- Validation Error Protection: `hide_input_in_errors=True`
- Settings Caching: `lru_cache`

## Database Isolation, Migrations & Security

- Environments: Separate Supabase Application DB (`BeBetter`) and Test DB (`BeBetter-Test`)
- Migration Entry Point: `python -m app.migrations --target <app|test> <upgrade|downgrade> <revision>`
- Safety Guards: `app.core.database_safety` verifies target project ref and permits `upgrade` only on `app`
- Supabase Data API: Disabled
- Row Level Security (RLS): Enabled on all five Phase 2 tables (`users`, `collections`, `vocabularies`, `known_words`, `scan_sessions`)
- Table & Default Grants Remediation: Alembic revision `a8e714b05899` revokes all privileges on the five Phase 2 tables from `PUBLIC`, `anon`, and `authenticated` and revokes `anon`/`authenticated` default table privileges for `postgres` in schema `public` (verified on `BeBetter-Test`; pending owner execution on `BeBetter` Application DB)

## Application Lifecycle

- Lifecycle Management: FastAPI Lifespan
- Engine Cleanup: `engine.dispose()`
- Mandatory Live Database Check on Startup: Disabled

## Database Health Check

- Internal Helper: `check_database_connection()`
- Verification Query: `SELECT 1`
- Public Database Health Endpoint: Not Required
- Existing Health Endpoint: Preserve (`GET /`, `GET /health`)

## Authentication & User Synchronization

- Identity Provider: Clerk (Google OAuth only; no Clerk Backend API calls or webhooks)
- Clerk Settings: `CLERK_ISSUER`, `CLERK_JWKS_URL`, `CLERK_AUTHORIZED_PARTIES`, optional `CLERK_AUDIENCE`, `CORS_ALLOWED_ORIGINS`
- JWT Verification: `RS256` only, `PyJWKClient` (300s JWKS cache, 5s network timeout, lazy fetch), 5s clock skew leeway, validates signature, `kid`, `iss`, `sub`, `exp`, `nbf`, `iat`, `azp`, `aud` (when configured), and `sts == "active"` (when present)
- Identity Dependency: `get_current_identity()` returns `AuthenticatedIdentity(clerk_user_id)` without DB access
- Database-backed Dependency: `get_current_user()` queries `public.users` by `clerk_user_id` read-only and returns HTTP `409` (`User synchronization required`) if unprovisioned
- Provisioning Endpoint: `POST /api/v1/auth/me` (explicit JIT provisioning via `sync_user()` using atomic PostgreSQL `INSERT ... ON CONFLICT DO NOTHING` for `users` and partial unique index `uq_collections_default_user` for Default Collection `"My Vocabulary"`)
- Retrieval Endpoint: `GET /api/v1/auth/me` (strictly read-only, returns `UserResponse`)
- Caching & Errors: `Cache-Control: no-store`, `Pragma: no-cache`; HTTP `401` (`WWW-Authenticate: Bearer`), `409`, `500`, `503` without exposing tokens or raw database errors
- CORS: Configured explicit origins (`http://localhost:3000` locally), `allow_credentials=False`, `Authorization` and `Content-Type` headers allowed

## Testing

- Framework: Pytest
- Unit / API Tests: Mocked DB connections, synthetic RSA keys, and mocked JWKS transport
- Live Database Tests: Opt-in integration tests (`--run-live-test-database`) restricted to `BeBetter-Test`
- Automated Test Isolation: No real credentials or Application DB writes in automated tests

## Deferred Scope (Phase 3–4)

- Vocabulary, Collection, Extraction, Review, and Reader APIs
- Migration of browser `localStorage` learning data into per-user PostgreSQL persistence
- Production deployment on Vercel (Frontend) and Render (Backend)
