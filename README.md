# Gradiora – Student Success & Early Support System

<div align="center">

**AI-powered early identification of student risk and structured intervention for improved retention.**

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js-000000?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=for-the-badge&logo=postgresql)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Deploy-Docker-2496ED?style=for-the-badge&logo=docker)](https://www.docker.com/)

</div>

---

## Overview

Gradiora is a production-ready, institutional SaaS platform that detects student risk across academic, emotional, and financial dimensions using explainable AI. It enables faculty and counselors to deliver timely, structured interventions while preserving student privacy and preventing stigmatization.

### Key Capabilities

- **Multi-dimensional Risk Detection** – Three independent ML models (Academic, Emotional, Financial) aggregate into an overall dropout probability
- **Explainable AI** – Every risk score comes with SHAP-powered factor explanations in plain language
- **Early Warning System** – Automated alerts for attendance drops, GPA declines, and stress spikes
- **Intervention Workflows** – Structured tracking of academic support, counseling, and financial aid
- **Privacy-by-Design** – Consent-gated data collection, no protected attributes in models, and complete audit trails
- **Bias Monitoring** – Continuous department-level disparity analysis and false positive rate auditing

---

## Architecture

```
┌─────────────┐      ┌──────────────┐      ┌───────────┐
│   Next.js   │─────▶│   FastAPI    │─────▶│ PostgreSQL│
│  Frontend   │ API  │   Backend    │  ORM │  Database │
└─────────────┘      └──────┬───────┘      └───────────┘
                           │
                    ┌──────▼───────┐
                    │   ML Engine  │
                    │ XGBoost/SHAP │
                    └──────────────┘
```

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | Next.js 15, Vanilla CSS | Role-based dashboards, data visualization |
| Backend | FastAPI, SQLAlchemy (async) | REST API, auth, RBAC, audit logging |
| Database | PostgreSQL 16, Alembic | 14 tables, async driver, migrations |
| ML Engine | XGBoost, Scikit-learn, SHAP | Risk models, explainability, bias monitoring |
| Infrastructure | Docker, Nginx | Multi-service orchestration, reverse proxy |

---

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 20+
- PostgreSQL 16+ (or Docker)

### Option 1: Docker (Recommended)

```bash
# Clone the repo
git clone https://github.com/your-org/gradiora.git
cd gradiora

# Copy environment config
cp .env.example .env

# Start all services
docker compose up --build
```

Access the application:
- **Frontend:** http://localhost:3000
- **API Docs:** http://localhost:8000/api/docs
- **Health Check:** http://localhost:8000/api/health

### Option 2: Local Development

```bash
# Backend
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

---

## Project Structure

```
gradiora/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry point
│   │   ├── config.py            # Environment configuration
│   │   ├── database.py          # Async SQLAlchemy setup
│   │   ├── models/              # ORM models (14 tables)
│   │   │   ├── institution.py   # Multi-tenant institution
│   │   │   ├── user.py          # User, Student, Faculty
│   │   │   ├── academic.py      # Academic records, Attendance
│   │   │   ├── engagement.py    # Engagement, Surveys, Financial
│   │   │   ├── risk.py          # Risk scores with SHAP
│   │   │   └── intervention.py  # Interventions, Bookings, Audit
│   │   ├── schemas/             # Pydantic request/response models
│   │   ├── routers/             # API endpoints (7 routers)
│   │   ├── utils/               # Security (JWT, bcrypt, RBAC)
│   │   ├── middleware/          # Audit logging middleware
│   │   └── services/            # Business logic services
│   ├── alembic/                 # Database migrations
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/                 # Next.js pages (12 routes)
│   │   │   ├── page.js          # Landing page
│   │   │   ├── login/           # Authentication
│   │   │   ├── register/        # Student & Faculty registration
│   │   │   ├── dashboard/       # Role-based dashboards (4)
│   │   │   ├── self-assessment/ # Emotional survey
│   │   │   ├── study-plan/      # Study plan generator
│   │   │   ├── booking/         # Counseling booking
│   │   │   └── transparency/    # How Gradiora works
│   │   └── lib/                 # API client, Auth context
│   └── Dockerfile
├── ml_engine/
│   ├── features/                # Feature engineering pipeline
│   ├── models/                  # Risk models (Academic, Emotional, Financial)
│   ├── explainability/          # SHAP integration
│   ├── monitoring/              # Bias detection
│   ├── risk_service.py          # High-level risk computation service
│   └── trained_models/          # Serialized model artifacts
├── infra/nginx/                 # Nginx reverse proxy config
├── docs/                        # Project documentation
├── docker-compose.yml
├── .env.example
└── .gitignore
```

---

## API Reference

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register/student` | Student registration |
| POST | `/api/v1/auth/register/faculty` | Faculty/Counselor/Admin registration |
| POST | `/api/v1/auth/login` | JWT login |
| GET | `/api/v1/auth/me` | Get current user profile |
| PATCH | `/api/v1/auth/consent` | Update data consent preferences |

### Academic Data

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/academic/records` | Submit academic record |
| GET | `/api/v1/academic/records` | Get student academic records |
| POST | `/api/v1/academic/attendance` | Submit attendance data |
| POST | `/api/v1/academic/engagement` | Submit engagement observation |
| POST | `/api/v1/academic/survey/emotional` | Submit emotional self-assessment |
| POST | `/api/v1/academic/financial` | Submit financial indicator |

### Risk Scores

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/risk/me` | Student's own risk history |
| GET | `/api/v1/risk/me/current` | Student's current risk score |
| GET | `/api/v1/risk/{student_id}` | Faculty view of student risk |
| GET | `/api/v1/risk/{student_id}/explain` | SHAP explanation of risk factors |
| GET | `/api/v1/risk/faculty/students` | All students sorted by risk |

### Interventions & Support

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/interventions` | Create intervention |
| PATCH | `/api/v1/interventions/{id}` | Update intervention status |
| POST | `/api/v1/bookings` | Book counseling session |
| GET | `/api/v1/bookings/me` | Student's bookings |
| GET | `/api/v1/notifications` | Get notifications |

### Admin & Analytics

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/admin/analytics` | Institution-wide analytics |
| GET | `/api/v1/admin/bias-audit` | Bias monitoring report |
| GET | `/api/v1/admin/audit-logs` | Access audit trail |

### Dashboard & Study Plan

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/dashboard/student` | Aggregated student dashboard |
| POST | `/api/v1/study-plan/generate` | Generate personalized study plan |
| GET | `/api/v1/study-plan/pdf/{student_id}` | Download study plan PDF |

Full interactive docs at: `http://localhost:8000/api/docs`

---

## User Roles

| Role | Capabilities |
|------|-------------|
| **Student** | View own risk scores, complete self-assessments, generate study plans, book support sessions |
| **Faculty** | View student risk data, submit engagement observations, create interventions |
| **Counselor** | Priority student listing, intervention management, booking management |
| **Admin** | Institution analytics, bias auditing, audit logs, all faculty capabilities |

---

## Risk Scoring

### Model Weights

| Model | Weight | Features |
|-------|--------|----------|
| Academic | 45% | Attendance, GPA trend, failed subjects, assignment rate, participation |
| Emotional | 30% | Stress, motivation, sleep quality, academic confidence (consent-gated) |
| Financial | 25% | Financial difficulty flag, correlated attendance/GPA drops (consent-gated) |

### Classification Thresholds

| Risk Level | Probability Range | Action |
|------------|-------------------|--------|
| Low | 0.0 – 0.39 | Routine monitoring |
| Medium | 0.4 – 0.69 | Proactive outreach recommended |
| High | 0.7 – 1.0 | Immediate intervention required |

---

## Ethics & Privacy

- **No Protected Attributes**: Gender, caste, religion, ethnicity are never used in predictions
- **Consent-Gated Collection**: Emotional and financial data require explicit student consent
- **Opt-Out Support**: Students can withdraw consent at any time
- **Audit Trails**: All access to risk data is logged
- **Bias Monitoring**: Continuous department-level fairness auditing
- **Non-Stigmatizing**: The system is positioned as a "Student Success & Early Support System"

---

## Environment Variables

See [`.env.example`](.env.example) for the complete list. Key variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `JWT_SECRET_KEY` | JWT signing secret | Required |
| `JWT_ALGORITHM` | JWT algorithm | `HS256` |
| `JWT_EXPIRATION_MINUTES` | Token TTL | `1440` |
| `BACKEND_CORS_ORIGINS` | Allowed CORS origins | `http://localhost:3000` |

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines, code standards, and contribution workflow.

---

## License

This project is built for educational and institutional use. See the [LICENSE](LICENSE) file for details.
