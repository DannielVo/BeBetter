# BeBetter — Backend Technical Decisions

**Status:** Approved  
**Phase:** 2 — Authentication & Database  
**Milestone:** 2.1 — Database Foundation  
**Working Branch:** `feat-auth-database`

## 1. Database Infrastructure — Step 2.1.2

**Status:** Implemented and Accepted

### 1.1. Dependencies

- SQLAlchemy: `>=2.0,<2.1`
- Psycopg: `psycopg[binary]>=3.2,<4.0`
- Pytest: `>=8.0,<9.0`

### 1.2. Database Access

- SQLAlchemy Mode: Synchronous
- Engine: `create_engine`
- ORM Base: `DeclarativeBase`
- Session Factory: `sessionmaker`
- Dependency Injection: FastAPI `Depends`
- Transaction Management: Explicit Commit
- Exception Handling: Rollback and Raise
- Session Cleanup: Always Close
- Session Expiration on Commit: `expire_on_commit=False`

### 1.3. Connection Pooling

- Connection Method: Supabase Session Pooler
- Connection Port: 5432
- `pool_size`: 3
- `max_overflow`: 2
- `pool_timeout`: 30
- `pool_pre_ping`: True
- `pool_recycle`: 1800
- Maximum Connections per Worker: 5
- SSL Mode: Require (`sslmode=require`)

### 1.4. Configuration Management

- Library: Pydantic Settings
- Configuration Pattern: Centralized
- Environment Loading: Absolute Path
- Environment Priority: OS Environment > `.env`
- Database Variable: `DATABASE_URL`
- Database Secret Type: `SecretStr`
- Configuration Validation: Fail Fast
- URL Validation: SQLAlchemy URL Parser
- Validation Error Protection: `hide_input_in_errors=True`
- Settings Caching: `lru_cache`
- URL Driver: `postgresql+psycopg`
- Percent-encode reserved characters in the database password when constructing the connection URL.
- Keep actual credentials outside tracked files, command arguments, and logs.

### 1.5. Application Lifecycle

- Lifecycle Management: FastAPI Lifespan
- Engine Cleanup: `engine.dispose()`
- Mandatory Live Database Check on Startup: Disabled

### 1.6. Database Health Check

- Internal Helper: `check_database_connection()`
- Verification Query: `SELECT 1`
- Public Database Health Endpoint: Not Required
- Existing Health Endpoint: Preserve

### 1.7. Testing

- Framework: Pytest
- Unit Tests: Mocked Database Connections
- Live Database Test: Manual Integration Verification
- Automated Test Isolation: No Real Credentials or Live Database for infrastructure unit tests
- Regression Tests: Existing API Endpoints

### 1.8. Historical Scope Exclusions

The following exclusions applied to Step 2.1.2 only:

- No ORM Business Models
- No Database Tables
- No Alembic Migrations
- No Clerk Authentication
- No Supabase SDK
- No Frontend Changes

The first three exclusions are superseded by the approved scope of Step 2.1.3. The remaining exclusions continue to apply to Step 2.1.3.

## 2. ORM & Migration — Step 2.1.3

**Status:** Technical Decisions Approved; Implementation Pending

### 2.1. Scope and Source of Truth

- Primary working directory: `backend/`.
- Read root-level and `docs/` files only when relevant to backend requirements or project guidelines.
- No frontend inspection or modification unless explicitly authorized.
- Database schema source of truth: `docs/note_BeBetter_Database_Design.md`.
- Preserve the accepted database infrastructure unless a scoped change is required by the approved ORM architecture.
- Implement exactly five business tables: `users`, `collections`, `vocabularies`, `known_words`, `scan_sessions`.
- Defer `review_states` and `review_histories` to Phase 4.

### 2.2. D1 — UUID Generation

- Primary Key Type: Native PostgreSQL UUID.
- Python Type: `uuid.UUID`.
- Generation Strategy: Database-generated UUID.
- Server Default: `gen_random_uuid()`.
- Apply to all five business-table primary keys.
- Do not require application-generated IDs for normal inserts.

### 2.3. D2 — Timestamp Management

- Database Type: `TIMESTAMPTZ`.
- Python Type: Timezone-aware `datetime`.
- Time Standard: UTC.
- `created_at`: `server_default=now()` on all five tables.
- `updated_at`: `server_default=now()` and SQLAlchemy `onupdate=func.now()` on `users`, `collections`, and `vocabularies`.
- Database Triggers: Not Required.
- SQL writers outside SQLAlchemy must explicitly maintain `updated_at`.

### 2.4. D3 — Deletion Strategy

| Relationship             | ON DELETE                        |
| ------------------------ | -------------------------------- |
| User → Collection        | CASCADE                          |
| User → Vocabulary        | CASCADE                          |
| User → KnownWord         | CASCADE                          |
| User → ScanSession       | CASCADE                          |
| Collection → Vocabulary  | CASCADE                          |
| ScanSession → Vocabulary | SET NULL (`source_scan_id` only) |

- Use database-managed hard deletion.
- Preserve vocabulary records when their source scan session is deleted.
- Use composite foreign key action `ON DELETE SET NULL (source_scan_id)` with default `MATCH SIMPLE` semantics.
- Keep `user_id` non-nullable and unchanged when deleting a scan session.
- PostgreSQL server version must be at least 15 for selective SET NULL; verify before migration execution.
- Do not configure cascading primary-key updates.
- Use `passive_deletes="all"` on parent-side relationships managed by database deletion actions; do not add ORM `delete` or `delete-orphan` cascades to those relationships.
- With `expire_on_commit=False`, future services must expire or refresh affected in-memory objects when database-managed actions change them.
- Future collection deletion flows must explicitly confirm the destructive effect on saved vocabulary.

### 2.5. D4 — Alembic Dependency

- Migration Framework: Alembic.
- Approved Version: `alembic==1.20.1`, subject to installation and compatibility verification.
- Installation Environment: `backend/.venv`.
- Install during Prompt 02B.2, not Prompt 02B.1.
- Record Alembic and required transitive dependencies in the existing requirements file.
- Preserve existing dependency versions unless a necessary change is separately approved.
- Verify dependency compatibility after installation; report blockers rather than silently selecting a different version.

### 2.6. D5 — Database Schema and Migration Target

- Database Schema: Explicit `public` schema.
- First Migration Target: Separate PostgreSQL test database.
- Test PostgreSQL Major Version: Match the target Supabase PostgreSQL major version.
- Verify server version, target identity, permissions, and backend-only exposure before execution.
- Run initial migration on the target Supabase database only after successful test-database verification and explicit execution approval.
- Destructive rollback/reapply verification: Disposable test database only.
- Do not automatically change Supabase grants, RLS, or Data API configuration.
- Do not downgrade a database containing data or stamp an inconsistent schema to bypass migration checks.

### 2.7. D6 — ORM Architecture and Implementation Conventions

#### Shared Base and Model Registry

- Define a single `DeclarativeBase` in `backend/app/core/base.py`.
- Keep the Base module independent of Settings, Engine, and application startup.
- Import and re-export the shared Base from `backend/app/core/database.py` for compatibility.
- Preserve existing Engine, Session, pooling, and lifecycle behavior.
- Register all five models through `backend/app/models/__init__.py` before accessing complete metadata.
- Ensure existing fixtures and module reloads do not create a second Base or metadata instance.

#### Approved Model Organization

```text
backend/app/
├── core/
│   ├── base.py
│   └── database.py
├── models/
│   └── __init__.py
└── modules/
    ├── auth/
    │   └── models.py          # User
    ├── collections/
    │   └── models.py          # Collection
    ├── vocabulary/
    │   └── models.py          # Vocabulary, KnownWord
    └── extraction/
        └── models.py          # ScanSession
```

- Add package `__init__.py` files where necessary.
- Use SQLAlchemy 2.x typed declarative mapping: `Mapped[...]`, `mapped_column()`, typed `relationship()`, and `back_populates`.
- Use stable naming conventions for primary keys, foreign keys, unique constraints, check constraints, and indexes.
- Use explicit joins and `foreign()` for overlapping composite foreign-key relationships.
- Relationship assignment must not overwrite ownership (`user_id`); synchronize only the relevant `collection_id` or `source_scan_id` for those composite relationships.
- Do not suppress mapping problems merely by adding `overlaps`.
- Do not use `Base.metadata.create_all()` for schema creation.

#### Database Constraints and Indexes

Preserve the approved Database Design, including:

- `users`: unique `clerk_user_id`.
- `collections`: foreign key to `users`, unique `(user_id, id)`, partial unique index on `user_id WHERE is_default = TRUE`.
- `vocabularies`: foreign key to `users`, composite ownership foreign keys to `collections(user_id, id)` and `scan_sessions(user_id, id)`, unique `(user_id, normalized_lemma, part_of_speech)`, source-type check (`manual`, `image`, `text`).
- `known_words`: foreign key to `users`, unique `(user_id, normalized_lemma, part_of_speech)`.
- `scan_sessions`: foreign key to `users`, unique `(user_id, id)`, source-type check (`image`, `text`), candidates stored as JSONB.

Approved additional non-unique indexes:

- `vocabularies(user_id, collection_id)`.
- `vocabularies(user_id, source_scan_id)`.

Do not duplicate indexes already provided by primary keys or unique constraints. Do not add speculative indexes or defaults that conceal missing required business data.

#### Database vs. Application Responsibilities

- Database: Referential integrity, same-owner composite foreign keys, per-table uniqueness, source-type checks, and at most one default collection per user.
- Application: JWT authorization, normalization and POS canonicalization, candidate validation, human confirmation, transactional default-collection provisioning, and cross-table vocabulary/known-word consistency.
- Do not automatically delete saved vocabulary when marking a word as known.
- Business services implementing these application responsibilities are outside Step 2.1.3.

### 2.8. Alembic Configuration and Migration Strategy

```text
backend/
├── alembic.ini
└── alembic/
    ├── env.py
    ├── script.py.mako
    ├── README
    └── versions/
        └── <revision>_create_database_foundation.py
```

- Metadata: `target_metadata = Base.metadata`, after importing the complete model registry.
- Offline mode: PostgreSQL dialect and shared metadata; no actual `.env` loading or Engine initialization.
- Online mode: Reuse centralized Settings and existing Engine; use a connection context manager and dispose of the Engine after execution.
- Never hardcode or log actual database credentials or connection URLs.
- Limit schema introspection and autogenerate scope to approved BeBetter objects; do not generate changes to unrelated Supabase objects.
- Write the initial revision from the approved schema and metadata; review offline upgrade and downgrade SQL before execution.
- Autogenerate, if needed, requires an authorized database connection and manual review.
- Initial revision: One root revision and one head.
- Upgrade order: `users` → `collections`, `scan_sessions`, `known_words` → `vocabularies`.
- Downgrade order: Reverse dependency order; no `DROP SCHEMA ... CASCADE`.
- `alembic_version` is a technical migration table, not one of the five business tables.

### 2.9. Implementation and Verification Workflow

| Prompt | Scope                                                 |
| ------ | ----------------------------------------------------- |
| 02A    | Repository Preflight & Implementation Plan — Accepted |
| 02B.1  | ORM Models, Constraints & Relationships               |
| 02B.2  | Alembic Setup & Initial Migration                     |
| 02C    | Migration Execution & Verification                    |

Verification requirements:

- ORM imports do not load credentials or initialize the Engine.
- Shared metadata contains exactly five approved business tables.
- PostgreSQL DDL matches the approved schema and constraints.
- `configure_mappers()` completes without relationship warnings.
- Run relevant mocked regression tests for affected infrastructure.
- Offline migration SQL supports upgrade and downgrade without secret exposure.
- Verify migration revision/head and actual schema using PostgreSQL catalogs or SQLAlchemy Inspector.
- Verify columns, nullability, defaults, FK actions, UNIQUE/CHECK constraints, and partial-index predicates.
- Use `alembic check` as supplementary drift verification, not a replacement for constraint inspection.
- Reserve comprehensive database integration, duplicate-race, cross-user ownership, deletion, and concurrency tests for Step 2.1.4.
- Avoid redundant audits and tests; rerun affected tests when implementation changes warrant it.

### 2.10. Scope Exclusions

- No Clerk Authentication or user provisioning implementation.
- No CRUD APIs or business services.
- No AI Extraction, Interactive Reader, or Spaced Repetition implementation.
- No review-state or review-history tables.
- No Supabase SDK or Supabase Auth.
- No frontend changes.
- No unauthorized live database operations, migrations, commits, pushes, or branch changes.

### 2.11. Outstanding Execution Prerequisites

- Confirm actual Supabase PostgreSQL major version and selective SET NULL support.
- Prepare and approve a separate PostgreSQL test database matching that major version.
- Verify Alembic installation and dependency compatibility during 02B.2.
- Confirm migration targets and permissions before 02C execution.

These prerequisites do not reopen approved D1–D6. If a prerequisite cannot be satisfied, report the blocker and obtain approval before changing the agreed approach.

## 3. Test Database Configuration & Migration Safety

**Phase:** Phase 2 — Authentication & Database  
**Milestone:** 2.1 — Database Foundation  
**Step:** 2.1.3 — ORM & Migration  
**Status:** Approved  
**Approval Date:** 2026-12-29

### Database Environments

| Configuration        | Application Database | Test Database                     |
| -------------------- | -------------------- | --------------------------------- |
| Supabase Project     | BeBetter             | BeBetter-Test                     |
| PostgreSQL Version   | 17.12                | 17.12                             |
| Connection Method    | Session Pooler       | Session Pooler                    |
| Database Driver      | Psycopg 3            | Psycopg 3                         |
| Port                 | 5432                 | 5432                              |
| SSL Mode             | require              | require                           |
| Environment Variable | `DATABASE_URL`       | `TEST_DATABASE_URL`               |
| Purpose              | Application data     | Migration and integration testing |

Both databases are hosted in independent Supabase projects.

### D7 — Test Database Environment Configuration

**Decision:** Maintain separate database connection configurations through centralized Pydantic Settings.

- Preserve `DATABASE_URL` for the Application Database.
- Introduce `TEST_DATABASE_URL` for the Test Database.
- Represent both database URLs using `SecretStr`.
- Reuse existing database URL validation requirements.
- Keep `TEST_DATABASE_URL` optional during normal application execution.
- Require valid test database configuration when explicitly selecting the Test Database.
- Update `backend/.env.example` with non-sensitive placeholders.
- Store actual credentials only in the git-ignored local environment file.
- Do not configure Test Database credentials in the deployed application environment.
- Never expose database credentials through logs, exceptions, command arguments, or version control.

### D8 — Explicit Database Target Selection

**Decision:** Require explicit database target selection through a controlled migration entry point for every online Alembic operation.

Use `backend/app/migrations.py` as the controlled entry point for online migrations. The module provides both CLI and programmatic interfaces that share the same safety validation.

Alembic remains the underlying migration tool.

| Command                                                 | Behavior                              |
| ------------------------------------------------------- | ------------------------------------- |
| `python -m app.migrations --target test upgrade head`   | Upgrade Test Database                 |
| `python -m app.migrations --target test downgrade base` | Downgrade Test Database               |
| `python -m app.migrations --target app upgrade head`    | Upgrade Application Database          |
| `python -m app.migrations --target app downgrade base`  | Reject: prohibited operation          |
| `python -m app.migrations upgrade head`                 | Reject: missing target                |
| `alembic upgrade head`                                  | Reject: uncontrolled online operation |
| `alembic -x target=test upgrade head`                   | Reject: uncontrolled online operation |
| `alembic upgrade head --sql`                            | Generate offline upgrade SQL          |
| `alembic downgrade head:base --sql`                     | Generate offline downgrade SQL        |

Requirements:

- Supported online targets are `app` and `test`.
- Use `app.migrations` as the controlled entry point for all online migrations.
- Provide a reusable programmatic interface through `run_migration(target, operation, revision)`.
- Apply the same safety validation to CLI and programmatic execution.
- Reject missing, invalid, duplicate, ambiguous, or unsupported targets.
- Reject unsupported operations and ambiguous revisions.
- Reject direct online Alembic CLI and programmatic calls outside the controlled execution path.
- Never implicitly select the Application Database.
- Never fall back to another database when target configuration is missing or invalid.
- Avoid private Alembic APIs, fragile CLI parsing, and undocumented operation detection mechanisms.
- Preserve credential-independent and network-free offline SQL generation.
- Normal FastAPI application execution continues to use `DATABASE_URL`.

### D9 — Database Safety Guards

**Decision:** Enforce database identity validation, target isolation, and operation restrictions through reusable safety guards before initializing a migration Engine, establishing a database connection, or executing destructive integration tests.

#### Expected Database Identity Configuration

| Environment Variable                 | Purpose                                                  |
| ------------------------------------ | -------------------------------------------------------- |
| `DATABASE_URL`                       | Application Database connection string                   |
| `TEST_DATABASE_URL`                  | Test Database connection string                          |
| `DATABASE_EXPECTED_PROJECT_REF`      | Expected Application Database Supabase Project Reference |
| `TEST_DATABASE_EXPECTED_PROJECT_REF` | Expected Test Database Supabase Project Reference        |

Expected project references must be obtained independently from the corresponding Supabase project dashboards.

#### Database Identity Validation

- Validate the selected database connection configuration.
- Parse database URLs using SQLAlchemy URL utilities.
- Extract the Supabase Project Reference from the Session Pooler username.
- Compare the extracted project reference against the independently configured expected project reference.
- Ensure Application and Test Database project references are different.
- Reject missing, malformed, mismatched, swapped, or same-project configurations.
- Reject unsupported connection formats and routing overrides that could compromise database identity validation.
- Do not rely solely on connection string, hostname, or database name inequality to establish database isolation.
- Fail closed when the configured target identity cannot be established.

#### Operation Safety

- Perform safety validation before initializing a migration Engine or establishing a database connection.
- Reject Application Database downgrade operations.
- Reject destructive integration testing against the Application Database.
- Reject direct online Alembic execution outside the controlled migration entry point.
- Reject unsupported or ambiguous migration operations.
- Provide reusable Test Database validation through `validate_test_database()` for future integration testing.
- Prevent unintended Application Database Engine initialization when selecting the Test Database.
- Preserve proper migration connection and Engine cleanup.
- Prevent database credential exposure in validation errors, logs, and diagnostic output.

The Application Database must never be used as a fallback for testing.

Setting `APP_ENV=test` must not implicitly switch the application to the Test Database.

#### Verification Boundaries

Configuration-level identity validation verifies that the configured connection identity matches the expected Supabase Project Reference. It does not independently establish the identity of the connected live database.

- Offline safety validation and mocked execution verification are covered by Prompt 02C.1.
- Live Test Database identity, connectivity, and migration verification are covered by Prompt 02C.2.
- Live Application Database identity, connectivity, and migration verification are covered by Prompt 02C.3.
- Comprehensive database integration testing is covered by Step 2.1.4 — Testing & Acceptance.

Safety guards protect operations executed through the controlled application and migration interfaces. They do not prevent direct database modifications performed outside these interfaces, such as through Supabase SQL Editor.

### D10 — Test-first Migration Execution

**Decision:** Validate migrations against the independent Test Database before applying them to the Application Database.

#### Stage 1 — Test Database Migration

1. Verify database target identity and connectivity.
2. Verify PostgreSQL server compatibility.
3. Verify the expected initial database schema and migration state.
4. Execute `upgrade head`.
5. Verify database schema and migration revision.
6. Execute `downgrade base`.
7. Verify removal of migration-managed business tables and related objects.
8. Execute `upgrade head` again.
9. Verify the final schema and migration revision.

Downgrade and re-upgrade operations are permitted only on the disposable Test Database.

#### Stage 2 — User Approval Gate

Application Database migration requires:

- Successful Test Database migration verification.
- Successful downgrade and re-upgrade verification.
- No unresolved Blocking or Major findings.
- Explicit user approval.

#### Stage 3 — Application Database Migration

1. Verify Application Database target identity.
2. Verify PostgreSQL server compatibility.
3. Verify the expected initial database schema and migration state.
4. Execute `upgrade head`.
5. Verify database schema and migration revision.
6. Confirm that unrelated database objects remain unaffected.

Do not execute downgrade, destructive testing, or unauthorized schema changes against the Application Database.

### D11 — Integration Testing Isolation

**Decision:** Use BeBetter-Test exclusively for live database integration testing.

The Test Database will support:

- Migration upgrade and downgrade verification.
- Primary key and foreign key enforcement.
- Unique and check constraint enforcement.
- Partial unique index enforcement.
- Duplicate record prevention.
- Composite ownership constraint enforcement.
- Cross-user data isolation verification.
- CASCADE deletion behavior.
- Selective `ON DELETE SET NULL (source_scan_id)` behavior.
- Transaction rollback verification.

Requirements:

- Keep integration tests isolated from Application Database data.
- Require explicit Test Database configuration.
- Validate database identity before destructive test operations.
- Use controlled test data and deterministic cleanup.
- Preserve offline execution of existing unit and regression tests.
- Do not require live database credentials for the existing offline test suite.

Comprehensive database integration testing belongs to Step 2.1.4 — Testing & Acceptance.

### Implementation Workflow — Prompt 02C

Prompt 02C — Migration Execution & Verification is divided into three implementation stages.

#### Prompt 02C.1 — Test Database Configuration & Safety Guards

Scope:

- Extend centralized environment configuration.
- Implement explicit Alembic database target selection.
- Implement database identity validation and safety guards.
- Update `.env.example`.
- Implement focused automated tests.
- Verify existing regression tests.
- Complete acceptance and Git commit.

Restrictions:

- No live database operations.
- No migration execution.
- No modification of the accepted ORM models or initial migration revision.

After acceptance, manually configure the required local environment variables.

#### Prompt 02C.2 — Test Database Migration & Verification

Scope:

- Verify Test Database configuration, identity, and connectivity.
- Execute initial migration against BeBetter-Test.
- Verify actual PostgreSQL schema and migration revision.
- Execute downgrade and verify cleanup.
- Re-apply the migration and verify the final schema.
- Report verification evidence for user acceptance.

Restrictions:

- No Application Database migration.
- No destructive operations against the Application Database.
- No unauthorized changes to Supabase project configuration.

Stop at the User Approval Gate.

#### Prompt 02C.3 — Application Database Migration & Verification

Prerequisites:

- Prompt 02C.2 accepted.
- Explicit user approval.

Scope:

- Verify Application Database configuration and identity.
- Execute the approved initial migration.
- Verify actual PostgreSQL schema and migration revision.
- Complete final acceptance of Step 2.1.3.

Restrictions:

- No Application Database downgrade.
- No destructive integration testing.
- No unrelated schema modifications.

### Approved Initial Migration

| Attribute                | Value                        |
| ------------------------ | ---------------------------- |
| Revision ID              | `c31f07a4d2b8`               |
| Down Revision            | `None`                       |
| Migration Name           | `create_database_foundation` |
| Business Tables          | 5                            |
| Offline Verification     | Passed                       |
| Automated Tests          | 96/96 passed                 |
| Live Migration Execution | Pending                      |

Business tables:

- `users`
- `collections`
- `scan_sessions`
- `known_words`
- `vocabularies`

The `alembic_version` table is managed by Alembic and is not considered a business table.

The approved initial migration must remain unchanged unless a verified implementation defect requires a correction and receives user approval.
