# Gradiora – Setup Guide

## Prerequisites

| Requirement | Version | Purpose |
|-------------|---------|---------|
| Python | 3.11+ | Backend API |
| Node.js | 20+ | Frontend |
| PostgreSQL | 16+ | Database |
| Docker | 24+ | Container deployment |
| Git | 2.40+ | Version control |

---

## Quick Start (Docker)

```bash
# 1. Clone
git clone https://github.com/your-org/gradiora.git
cd gradiora

# 2. Configure
cp .env.example .env
# Edit .env with your settings (at minimum, change JWT_SECRET_KEY)

# 3. Launch
docker compose up --build -d

# 4. Verify
curl http://localhost:8000/api/health
# Should return: {"status":"healthy","service":"gradiora-api","version":"1.0.0"}
```

**Services:**

| Service | URL | Description |
|---------|-----|-------------|
| Frontend | http://localhost:3000 | Next.js UI |
| Backend API | http://localhost:8000 | FastAPI |
| API Docs | http://localhost:8000/api/docs | Swagger UI |
| Nginx | http://localhost:80 | Reverse proxy |

---

## Local Development Setup

### Step 1: Database

```bash
# Option A: Docker
docker run -d --name gradiora-db \
  -e POSTGRES_USER=gradiora \
  -e POSTGRES_PASSWORD=gradiora_dev_pass \
  -e POSTGRES_DB=gradiora \
  -p 5432:5432 \
  postgres:16-alpine

# Option B: Local PostgreSQL
# Create database and user manually
```

### Step 2: Backend

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp ../.env.example ../.env
# Edit ../.env

# Run database migrations
alembic upgrade head

# Start development server
uvicorn app.main:app --reload --port 8000
```

### Step 3: Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

---

## Environment Configuration

Copy `.env.example` to `.env` and configure:

```env
# Database (required)
POSTGRES_USER=gradiora
POSTGRES_PASSWORD=your_secure_password
POSTGRES_DB=gradiora
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
DATABASE_URL=postgresql+asyncpg://gradiora:your_secure_password@localhost:5432/gradiora

# Security (required – change in production!)
SECRET_KEY=your-random-secret-key-at-least-32-chars
JWT_SECRET_KEY=your-jwt-secret-key
JWT_ALGORITHM=HS256
JWT_EXPIRATION_MINUTES=1440

# Application
BACKEND_PORT=8000
FRONTEND_PORT=3000
BACKEND_CORS_ORIGINS=http://localhost:3000

# ML Models (auto-created)
ML_MODEL_PATH=./ml_engine/trained_models
```

---

## Database Migrations

```bash
cd backend

# Create a new migration after model changes
alembic revision --autogenerate -m "describe your changes"

# Apply migrations
alembic upgrade head

# View migration history
alembic history

# Rollback
alembic downgrade -1
```

---

## First Run Checklist

1. ✅ Database running and accessible
2. ✅ `.env` configured with your database credentials
3. ✅ Backend starts without errors (`uvicorn app.main:app`)
4. ✅ Tables auto-created on first startup
5. ✅ API docs accessible at `/api/docs`
6. ✅ Frontend starts (`npm run dev`)
7. ✅ Register a student account
8. ✅ Login and access the dashboard

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| `Connection refused` on database | Check PostgreSQL is running and credentials match `.env` |
| `Module not found` (Python) | Activate virtual environment and run `pip install -r requirements.txt` |
| `Module not found` (Node) | Run `npm install` in the `frontend/` directory |
| CORS errors | Verify `BACKEND_CORS_ORIGINS` includes your frontend URL |
| JWT validation fails | Ensure `JWT_SECRET_KEY` is the same across restarts |
| Docker build fails | Try `docker compose down -v` then `docker compose up --build` |
