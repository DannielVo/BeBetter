# Database Infrastructure — Technical Decisions

## Dependencies

- SQLAlchemy: >=2.0,<2.1
- Psycopg: psycopg[binary]>=3.2,<4.0
- Pytest: >=8.0,<9.0

## Database Access

- SQLAlchemy Mode: Synchronous
- Engine: create_engine
- ORM Base: DeclarativeBase
- Session Factory: sessionmaker
- Dependency Injection: FastAPI Depends
- Transaction Management: Explicit Commit
- Exception Handling: Rollback and Raise
- Session Cleanup: Always Close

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
- Configuration Pattern: Centralized
- Environment Loading: Absolute Path
- Environment Priority: OS Environment > .env
- Database Variable: DATABASE_URL
- Database Secret Type: SecretStr
- Configuration Validation: Fail Fast
- URL Validation: SQLAlchemy URL Parser
- Validation Error Protection: hide_input_in_errors=True
- Settings Caching: lru_cache

## Application Lifecycle

- Lifecycle Management: FastAPI Lifespan
- Engine Cleanup: engine.dispose()
- Mandatory Live Database Check on Startup: Disabled

## Database Health Check

- Internal Helper: check_database_connection()
- Verification Query: SELECT 1
- Public Database Health Endpoint: Not Required
- Existing Health Endpoint: Preserve

## Testing

- Framework: Pytest
- Unit Tests: Mocked Database Connections
- Live Database Test: Manual Integration Verification
- Automated Test Isolation: No Real Credentials or Live Database
- Regression Tests: Existing API Endpoints

## Scope Exclusions

- No ORM Business Models
- No Database Tables
- No Alembic Migrations
- No Clerk Authentication
- No Supabase SDK
- No Frontend Changes