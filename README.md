# BeBetter

> AI-Powered English Learning Platform

BeBetter is an AI-powered English learning platform designed to transform everyday English content into personalized learning materials through intelligent vocabulary extraction, interactive reading, and spaced repetition.

The project combines AI-powered language understanding with deterministic business logic to provide a reliable, personalized, and interactive learning experience.

## Project Objectives

- Simplify vocabulary discovery and collection from real-world content.
- Help users learn English vocabulary through contextual understanding.
- Improve vocabulary retention through spaced repetition.
- Provide an interactive reading and listening experience.
- Build a reliable, maintainable, and secure full-stack application.

## Core Learning Workflow

**Discover → Understand → Collect → Review → Retain**

1. **Discover:** Upload images or enter English text.
2. **Understand:** Extract content and vocabulary using AI.
3. **Collect:** Review, edit, and save vocabulary to personal collections.
4. **Review:** Practice vocabulary through flashcards and spaced repetition.
5. **Retain:** Track learning progress and improve long-term retention.

## Product Roadmap

| Version | Release                           | Planned Features                                          |
| ------- | --------------------------------- | --------------------------------------------------------- |
| v1.0    | AI Vocabulary Collector           | AI extraction, authentication, vocabulary management      |
| v1.1    | Smart Learning System             | Flashcards, SM-2, daily reviews, learning dashboard       |
| v1.2    | Interactive Reader                | Interactive reading, contextual meanings, Text-to-Speech  |
| v1.3    | Multi-source Learning             | URL/PDF extraction, advanced NLP, multiple collections    |
| v2.0    | Personalized AI Learning Platform | Adaptive learning, pronunciation assessment, gamification |

**Target MVP:** v1.2 — Interactive Reader.

## Technology Stack

| Category                | Technology                        |
| ----------------------- | --------------------------------- |
| Frontend                | Next.js, TypeScript, Tailwind CSS |
| Backend                 | FastAPI, Python                   |
| Authentication          | Clerk, Google OAuth, JWT          |
| Database                | Supabase, PostgreSQL              |
| ORM & Migration         | SQLAlchemy, Alembic               |
| Artificial Intelligence | Gemini API                        |
| Learning Algorithm      | Spaced Repetition, SM-2           |
| Speech                  | Web Speech API                    |
| Testing                 | Pytest, Vitest                    |
| Deployment              | Vercel, Render                    |
| Version Control         | Git, GitHub                       |

## System Architecture

BeBetter follows a **Decoupled Frontend–Backend Architecture** with a **Modular Monolith** backend.

```mermaid
flowchart TD
    U[User] --> FE[Next.js Frontend]
    FE <--> AUTH[Clerk Authentication]
    FE -->|REST API + JWT| BE[FastAPI Backend]
    BE -->|JWT Verification| AUTH
    BE --> DB[(Supabase PostgreSQL)]
    BE --> AI[Gemini API]
    FE --> TTS[Web Speech API]
```

### Hybrid AI Architecture

The system separates AI-driven capabilities from deterministic business logic.

| AI-driven                   | Deterministic Logic         |
| --------------------------- | --------------------------- |
| Image and text extraction   | Input and schema validation |
| Vocabulary suggestions      | Vocabulary normalization    |
| Contextual meanings         | Duplicate detection         |
| Lemma suggestions           | Database persistence        |
| Example sentence generation | SM-2 review scheduling      |

AI-generated vocabulary suggestions require user confirmation before being saved.

## Project Structure

The project uses a monorepo with independently developed and deployed frontend and backend applications.

```text
BeBetter/
├── frontend/
├── backend/
├── docs/
│   ├── note_BeBetter_Overview.md
│   └── note_BeBetter_Roadmap.md
├── AGENTS.md
├── README.md
└── .gitignore
```

## Development Approach

BeBetter follows a **Spec-Driven and AI-Assisted Development** approach, emphasizing:

- Requirements and specifications before implementation.
- Human-in-the-loop approval.
- Clean and maintainable code.
- Security and privacy by design.
- Automated testing and evidence-based validation.
- Incremental development and continuous improvement.

## Git Workflow

The project follows a Simplified Git Flow.

- `main`: Stable project foundation and production releases.
- `development`: Feature integration.
- `feat-*`: New feature development.
- `fix-*`: Bug fixes.
- `refactor-*`: Code improvements.
- `test-*`: Testing improvements.
- `docs-*`: Documentation updates.
- `chore-*`: Configuration and maintenance.
- `deploy-*`: Deployment and release preparation.

Conventional Commits and non-fast-forward merges (`--no-ff`) are used to maintain a clear development history.

## Documentation

| Document                                             | Description                                            |
| ---------------------------------------------------- | ------------------------------------------------------ |
| [Project Overview](docs/note_BeBetter_Overview.md)   | Product specifications, requirements, and architecture |
| [Development Roadmap](docs/note_BeBetter_Roadmap.md) | Development phases, milestones, and progress tracking  |
| [AGENTS.md](AGENTS.md)                               | Repository-wide instructions for AI coding assistants  |

## Project Status

**Current Phase:** Phase 2 — Authentication & Database (`In Review` on `feat-auth-database`; pending owner execution of Alembic grants remediation `a8e714b05899` on `BeBetter` Application DB and final merge to `development`).

### Current Limitations (Phase 2)

- Local User identity is synchronized with PostgreSQL (`POST /api/v1/auth/me`, `GET /api/v1/auth/me`) and each user is provisioned a Default Collection (`My Vocabulary`), while existing learning data in the UI remains stored in browser `localStorage` and is not yet isolated per account. Full server-side learning data isolation is planned for Phase 3–4 before multi-user production launch.
