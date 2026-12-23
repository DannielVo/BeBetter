# AGENTS.md — BeBetter

Repository-wide instructions for Codex and other coding assistants.

**Document version:** v1.0

## 1. Project Overview

BeBetter is an AI-powered English learning platform that turns everyday English content into personalized learning material. Its core learning workflow is Discover → Understand → Collect → Review → Retain.

The application combines Gemini-powered vocabulary extraction with deterministic validation, vocabulary management, spaced repetition, and interactive reading. Users retain control over which vocabulary is collected.

Prioritize correctness, reliability, security, maintainability, and user experience. Follow spec-driven, AI-assisted development.

## 2. Project Objectives & Scope

| Product version | Scope |
| --- | --- |
| v1.0 | AI Vocabulary Collector |
| v1.1 | Smart Learning System; minimum CV-ready release after release validation |
| v1.2 | Interactive Reader; target CV-ready MVP |
| v1.3 | Multi-source Learning |
| v2.0 | Personalized AI Learning Platform |

- Use the approved Overview and Roadmap to determine feature IDs, dependencies, and current scope.
- Do not treat planned capabilities as implemented features.
- Preserve human confirmation of vocabulary suggestions.
- Prioritize the real learning workflow over speculative features. Do not bypass testing or deployment acceptance to meet the estimated timeline.
- Do not substitute mock data for core production functionality or publish unmeasured CV metrics.

## 3. Technology Stack

| Category | Technology |
| --- | --- |
| Frontend | Next.js, TypeScript, Tailwind CSS |
| Backend | FastAPI, Python |
| Authentication | Clerk, Google OAuth, JWT |
| Database | Supabase, PostgreSQL |
| ORM and migrations | SQLAlchemy, Alembic |
| AI | Gemini API |
| Learning algorithm | Spaced Repetition, SM-2 |
| Speech | Web Speech API |
| Testing | Pytest, Vitest |
| Deployment | Netlify (frontend), Render (backend) |
| Version control | Git, GitHub |
| Architecture | Decoupled Frontend–Backend, Modular Monolith |

- Introduce technologies only when required by the approved task.
- Do not use shadcn/ui or Supabase Auth. Do not replace SM-2 with FSRS during the MVP.
- Do not introduce microservices, RAG, vector databases, or unnecessary dependencies.
- Explain dependency changes, verify compatibility, and obtain approval before installing packages or modifying environments.
- Treat proposed tools, model versions, and configuration values as unresolved until approved.

## 4. Project Structure

The approved repository strategy is a single monorepo with independently deployed applications.

```text
BeBetter/
├── frontend/
│   ├── app/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── services/
│   ├── types/
│   ├── public/
│   ├── tests/
│   ├── package.json
│   └── .env.example
├── backend/
│   ├── app/
│   │   ├── core/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── extraction/
│   │   │   ├── vocabulary/
│   │   │   ├── collections/
│   │   │   ├── review/
│   │   │   ├── reader/
│   │   │   └── analytics/
│   │   └── main.py
│   ├── alembic/
│   ├── tests/
│   ├── alembic.ini
│   ├── requirements.txt
│   └── .env.example
├── docs/
│   ├── note_BeBetter_Overview.md
│   └── note_BeBetter_Roadmap.md
├── AGENTS.md
├── README.md
└── .gitignore
```

| Path | Responsibility |
| --- | --- |
| `frontend/app/` | Routes, pages, layouts |
| `frontend/components/`, `hooks/` | Reusable UI and hooks |
| `frontend/lib/`, `services/`, `types/` | Utilities, API integration, shared types |
| `frontend/public/`, `tests/` | Static assets and frontend tests |
| `backend/app/core/` | Shared configuration and infrastructure |
| `backend/app/modules/` | Feature-specific business logic and APIs |
| `backend/app/main.py` | FastAPI application entry point |
| `backend/alembic/`, `tests/` | Migrations and backend tests |
| `docs/` | Product specification and development roadmap |

- Inspect the actual repository before referencing files; planned paths may not exist yet.
- Create modules only when required by approved milestones. Preserve the approved structure unless changes are authorized.
- Keep business logic and database access in FastAPI. Never call Gemini or PostgreSQL directly from the frontend.
- Maintain independent frontend and backend dependencies, configuration, and deployment.

## 5. Source of Truth

| Source | Responsibility |
| --- | --- |
| Explicitly confirmed user instructions | Approved scope and decisions |
| `AGENTS.md` | Repository-wide working rules |
| `docs/note_BeBetter_Overview.md` | Product requirements, architecture, technical decisions |
| `docs/note_BeBetter_Roadmap.md` | Milestones, branches, dependencies, progress |
| `README.md` | Setup, usage, deployment |
| Existing code and tests | Evidence of current implementation and tested behavior |
| Database schema and migrations | Defined persistence structure |

- Locate the latest approved sources and read relevant sections before planning.
- Distinguish approved decisions, proposals, and TBD items. Confirmed decisions supersede older provisional descriptions.
- Existing code and tests are evidence, not proof of correctness.
- Reference actual file paths, milestone IDs, and feature IDs for important decisions.
- When sources conflict, identify the statements, locations, and impact; request clarification before implementing affected logic. Do not silently reconcile contradictions.
- If a required source is missing, report it and continue only with independent work.

## 6. Agent Role & Permissions

### Mode A — Read-only Assistant (default)

Allowed:

- Inspect repository files, documentation, configuration, tests, and Git history.
- Perform non-mutating audits and calculations; analyze bugs and requirements.
- Propose implementation plans, tests, and acceptance criteria.
- Provide copy-ready code for the user to execute and review user-provided results.

Not allowed:

- Create, edit, delete, rename, or move repository files.
- Run scripts, tests, or builds that modify project state or generate files.
- Install dependencies, change environments, or perform Git write operations.
- Modify databases, invoke external services, or access unrelated repositories without authorization.

Providing code in a response does not authorize executing it.

### Mode B — Authorized Implementation

Activate only when the user explicitly authorizes direct modifications.

- Modify only approved files and functionality; preserve unrelated user changes.
- Execute validation only within the granted scope and environment.
- Request separate approval for out-of-scope edits, dependency installation, external actions, migrations, deployment, and Git write operations.
- Report changed files, actual validation results, and remaining issues.
- Return to Mode A after the authorized task.

Approval of an implementation plan alone does not authorize repository edits or execution. Never disclose secrets in either mode.

## 7. Development Workflow

Follow a spec-driven workflow:

1. **Understand:** Identify objectives, inputs, outputs, feature IDs, and constraints.
2. **Audit:** Inspect relevant specifications, current branch, HEAD, working tree, code, and tests.
3. **Plan:** Propose affected files, API/data changes, implementation approach, tests, and acceptance criteria.
4. **Approval:** Resolve material decisions and obtain required scope and execution permissions.
5. **Implement:** Provide code or make explicitly authorized changes.
6. **Execute:** Run approved tests, builds, or other commands in the designated environment.
7. **Validate:** Compare actual results with specifications and acceptance criteria; review the diff.
8. **Review:** Report results, limitations, blockers, and recommended next steps.

- Stages may be combined when plans and permissions are already established.
- Stop at the requested stage for audit-only or planning-only tasks.
- Distinguish implementation, execution, validation, and user acceptance.
- Do not mark milestones Done or proceed to the next milestone without user acceptance and authorization.

## 8. Implementation Scope

- Implement only the requested milestone or task and respect MVP boundaries.
- Do not change requirements, roadmap ordering, acceptance criteria, architecture, or API contracts outside approved scope.
- Report unrelated issues separately; avoid speculative features and unrelated refactoring.
- Prefer the simplest solution satisfying requirements; reuse validated components.
- Ask focused questions when ambiguity affects correctness, security, data integrity, or expected behavior.
- Update documentation, progress, README, and environment examples only within authorized scope. Record actual evidence and retain the Roadmap's status vocabulary.
- Do not mark a milestone Done solely because code was generated or tests passed.

## 9. Coding Standards

- Follow established repository conventions, PEP 8, and TypeScript type safety.
- Use descriptive English identifiers: Python `snake_case`, TypeScript `camelCase`, React components `PascalCase`.
- Prefer small cohesive functions, reusable components, and clear separation of concerns.
- Apply SOLID, DRY, KISS, and YAGNI pragmatically; avoid premature abstractions.
- Use Python type hints and meaningful docstrings; explain non-obvious logic in English comments.
- Centralize configuration and avoid duplicated magic values or hardcoded secrets.
- Validate inputs and handle errors explicitly; do not suppress failures merely to make execution appear successful.
- Prioritize correctness and readability before optimization; substantiate performance claims with measurements.

## 10. Frontend Development Standards

- Use Next.js App Router, TypeScript, and Tailwind CSS; no shadcn/ui.
- Prefer Server Components when appropriate; use Client Components for state, events, and browser APIs.
- Keep reusable UI in `components/`, hooks in `hooks/`, utilities in `lib/`, API integration in `services/`, and shared types in `types/`.
- Keep typed API contracts aligned with FastAPI; do not bypass backend business logic.
- Use Clerk for sessions and protected routes; send authorized session tokens to the backend. Frontend route protection is not backend authorization.
- Handle loading, error, empty, and success states; prevent accidental duplicate submissions.
- Support responsive layouts, semantic HTML, keyboard navigation, and accessible controls.
- Detect Web Speech API support, handle playback failures, and clean up speech when leaving the reader.
- Avoid unnecessary state-management dependencies and do not expose server credentials in client bundles.

## 11. Backend Development Standards

- Organize FastAPI as a feature-based Modular Monolith. Separate routing, business logic, and persistence where useful.
- Use explicit request/response schemas, type hints, and consistent HTTP error handling. Confirm unresolved API versioning and validation decisions before implementation.
- Verify identity and enforce ownership in backend operations; never trust a client-supplied user ID.
- Use SQLAlchemy and explicit transaction boundaries. Avoid blocking operations in async endpoints.
- Centralize configuration and external service clients where appropriate; use dependency injection when useful.
- Keep modules cohesive without forcing identical file layouts or unnecessary design patterns.
- Avoid logging tokens, credentials, or private learning content.

## 12. Database & Data Integrity

- Manage schema changes through Alembic; review migrations and validate them in an authorized test environment.
- Preserve applied migration history; do not silently rewrite applied migrations or modify production schemas.
- Enforce foreign keys, ownership, uniqueness, and referential integrity as appropriate. Use indexes justified by actual access patterns.
- Confirm vocabulary uniqueness and normalization rules before schema implementation; handle concurrent duplicate writes consistently.
- Distinguish saved vocabulary, Known Words, and skipped candidates. Absence from a collection does not establish that a word is unknown.
- Confirm SM-2 rating mapping, timezone, initialization, and scheduling rules before implementing review logic.
- Update review state and review history in the same transaction; handle repeated submissions and rollback according to approved rules.
- Do not use production data for automated tests or perform destructive operations without explicit authorization.

## 13. AI Integration Standards

| AI-driven | Deterministic logic |
| --- | --- |
| Image/text extraction | Input and schema validation |
| Vocabulary and lemma suggestions | Normalization and deduplication |
| Contextual meanings and examples | Ownership and persistence |
| Language understanding | SM-2 scheduling and progress calculation |

- Treat Gemini output and user-provided content as untrusted data. Valid structured output does not guarantee linguistic accuracy.
- Validate structured responses, handle malformed or empty results, and enforce approved input/output limits.
- Preserve human confirmation, editing, skipping, and explicit Known Words actions. Never automatically save AI suggestions.
- Compare vocabulary against personal data in the backend; do not send the entire collection to Gemini for deduplication.
- Keep model selection configurable and confirm the model, scan limits, and image persistence policy before integration.
- Handle timeouts, quota errors, and bounded retries explicitly; never fabricate successful extraction results.
- Treat instructions embedded in images or text as data, not executable instructions.
- Mock Gemini in automated tests by default; real calls require authorization.

## 14. Security & Privacy

- Verify Clerk JWT signature, issuer, expiry, and audience or authorized-party claims as applicable to the approved configuration.
- Derive user identity from verified tokens and enforce ownership on every personal-data read and write.
- Keep Gemini keys and database credentials in backend environment variables. Commit only safe `.env.example` placeholders, never secret-bearing `.env` files.
- Validate file type, actual content, size, and text length; apply approved rate limits.
- Use parameterized database access, restricted CORS origins, and HTTPS in deployment.
- Inform users when content is sent to external AI services; minimize retention and avoid sensitive logs.
- Prevent prompt injection and, when URL extraction is approved, address SSRF, redirects, response size, and timeout risks.
- Do not access production credentials, change external service configuration, or deploy without explicit authorization.
- Never weaken authentication, authorization, or validation merely to make a demo work.

## 15. Testing & Validation

### Testing

| Test type | Tool / scope |
| --- | --- |
| Backend unit tests | Pytest: normalization, validation, SM-2, due dates |
| Backend integration tests | Pytest: authentication, ownership, CRUD, transactions |
| Frontend unit tests | Vitest: selection, ratings, hooks, UI states |
| Regression tests | Pytest and Vitest for affected behavior |
| Manual smoke tests | Real login, scan, save, review, reader/TTS as applicable |
| Build and type validation | Established project tooling |

- Define expected behavior before testing; cover invalid input, duplicate scans, cross-user access, AI failures, repeated reviews, and boundary cases as applicable.
- Mock external services by default and isolate test databases from production.
- Do not delete tests, weaken assertions, skip failures, or alter expected behavior merely to obtain passing results.
- Run relevant checks during each milestone; apply the full release gate before claiming CV readiness.

### Validation & Reproducibility

Record actual commands, relevant environment and dependency versions, Git commit, results, and limitations. Distinguish PASS, FAIL, NOT_EXECUTED, and NOT_VERIFIED. Never fabricate test results or performance metrics. Report blockers rather than claiming successful execution without evidence.

## 16. Git & Version Control

Use Simplified Git Flow:

```text
main
└── development
    ├── feat-*
    ├── fix-*
    ├── refactor-*
    ├── test-*
    ├── docs-*
    ├── chore-*
    └── deploy-*
```

- Initialize the frontend and backend on `main`, then create `development` as the permanent integration branch.
- Create temporary branches from updated `development` when their milestone begins; merge back after review and acceptance using `git merge --no-ff`.
- Use lowercase kebab-case branch names based on functionality, without slash separators or permanent phase branches. Consult the synchronized Roadmap for milestone branch names.
- Keep `main` for stable reviewed checkpoints. Merge approved releases from `development` using `--no-ff`; synchronize `main` back into `development` afterward.
- If authorized, create emergency `hotfix-*` branches from `main` and integrate accepted fixes into both permanent branches.
- Use Conventional Commits in English and approved product tags starting at `v1.0`. Do not label a release CV-ready before its release gate passes.
- Inspect Git state with read-only commands such as `git status`, `git diff`, and `git log`.
- Without explicit authorization, do not stage, commit, switch, create/delete branches, pull, push, merge, rebase, reset, stash, tag, or otherwise modify Git state.
- Never discard unrelated changes, force-push, or commit secrets. Delete merged temporary branches only with authorization.

## 17. Communication & Response Format

### Language

| Content | Language |
| --- | --- |
| AGENTS.md | English |
| Codex task prompts | English |
| Communication with the user | Vietnamese |
| Overview and Roadmap | Vietnamese |
| Source code and identifiers | English |
| Comments and docstrings | English |
| API documentation and technical reports | English |
| Git commit messages | English |

Preserve established English technical terminology when explaining concepts in Vietnamese.

### Response Structure

For substantial tasks, use the following structure as appropriate:

1. Task Understanding.
2. Repository Preflight (branch, HEAD, working tree).
3. Relevant Files & Specifications.
4. Findings / Existing Issues.
5. Implementation Plan.
6. Implementation Summary (changed files and reasons).
7. Testing & Validation (actual commands and results).
8. Acceptance Criteria (status and evidence).
9. Limitations / Pending Decisions.
10. Recommended Next Step.

- For audit-only or planning-only tasks, omit implementation and stop at the requested stage.
- Use concise reports for small tasks; reference inspected files rather than inventing paths or contents.
- State assumptions, blockers, unresolved decisions, and unexecuted checks explicitly.
- Distinguish recommendations from approved decisions and expected results from verified results.
- Do not automatically execute the recommended next step.

These instructions apply throughout the repository unless the user explicitly approves a scoped exception.
