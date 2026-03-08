# Contributing to Gradiora

Thank you for your interest in contributing to Gradiora! This document provides guidelines and standards for contributing to the project.

---

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 20+
- PostgreSQL 16+ (or Docker)
- Git

### Development Setup

```bash
# 1. Fork and clone
git clone https://github.com/your-username/gradiora.git
cd gradiora

# 2. Backend setup
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt

# 3. Frontend setup (new terminal)
cd frontend
npm install

# 4. Start PostgreSQL (via Docker)
docker run -d --name gradiora-db \
  -e POSTGRES_USER=gradiora \
  -e POSTGRES_PASSWORD=gradiora_dev_pass \
  -e POSTGRES_DB=gradiora \
  -p 5432:5432 postgres:16-alpine

# 5. Configure environment
cp .env.example .env
# Edit .env with your local database credentials

# 6. Run the application
# Terminal 1: Backend
uvicorn app.main:app --reload --port 8000

# Terminal 2: Frontend
npm run dev
```

---

## Code Standards

### Python (Backend)

- Follow **PEP 8** conventions
- Use **type hints** for function signatures
- Use **async/await** for all database operations
- All endpoints must include proper **docstrings**
- Pydantic models for all request/response schemas
- SQLAlchemy models must define proper **relationships and constraints**

### JavaScript (Frontend)

- Use **functional components** with React hooks
- No external CSS frameworks; use the **design system tokens** in `globals.css`
- All interactive elements must have **unique IDs**
- API calls go through the centralized `lib/api.js` client
- Use **semantic HTML** elements

### General

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/)
  - `feat:` new features
  - `fix:` bug fixes
  - `docs:` documentation changes
  - `refactor:` code restructuring
  - `test:` test additions/updates
- Keep PRs focused and manageable (< 400 lines when possible)

---

## Project Architecture

```
backend/app/
├── main.py          → Application entry, middleware, router registration
├── config.py        → Environment configuration (Pydantic-settings)
├── database.py      → Async SQLAlchemy engine and session factory
├── models/          → ORM models (extend Base from database.py)
├── schemas/         → Pydantic request/response models
├── routers/         → API endpoint handlers
├── utils/           → Security, helpers
├── middleware/       → Audit logging, etc.
└── services/        → Business logic (separate from routers)
```

### Key Conventions

- **Routers** handle HTTP; **services** handle business logic
- **Models** define database schema; **schemas** define API contracts
- Security dependencies use the `require_role()` factory
- All sensitive routes are audit-logged via middleware

---

## Adding New Features

### Backend Endpoint

1. Add/modify the **ORM model** in `models/`
2. Create **Pydantic schemas** in `schemas/`
3. Write the **router** with proper auth dependencies
4. Register the router in `main.py`
5. Create Alembic migration: `alembic revision --autogenerate -m "description"`

### Frontend Page

1. Create a new directory under `src/app/`
2. Use design system classes from `globals.css`
3. Add API methods to `lib/api.js`
4. Protect routes with localStorage auth checks

---

## Ethics Guidelines

When contributing to Gradiora, ensure:

- **No protected attributes** (gender, caste, religion, ethnicity) are used in any ML feature
- **Consent checks** are enforced before accessing emotional or financial data
- Risk scores are presented as **support indicators**, never as judgments
- All data access is **logged** via the audit middleware
- New features undergo **bias impact assessment**

---

## Submitting Changes

1. Create a feature branch: `git checkout -b feat/your-feature`
2. Make changes following the code standards above
3. Test your changes locally
4. Push and create a Pull Request
5. Request review from a maintainer

---

## License

By contributing, you agree that your contributions will be licensed under the project's license.
