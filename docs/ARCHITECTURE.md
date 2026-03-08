# Gradiora – Architecture Documentation

## System Architecture Overview

Gradiora follows a three-tier architecture with a separate ML engine module:

```
┌──────────────────────────────────────────────────────────────┐
│                        Nginx (Port 80)                       │
│                    Reverse Proxy + Load Balancer             │
└────────────┬──────────────────────────────┬──────────────────┘
             │                              │
     ┌───────▼────────┐            ┌────────▼──────────┐
     │   Next.js       │            │     FastAPI        │
     │   Frontend      │◄──────────▶│     Backend        │
     │   (Port 3000)   │   REST     │     (Port 8000)    │
     └────────────────┘   API      └───────┬────────────┘
                                           │
                                ┌──────────┼──────────┐
                                │          │          │
                         ┌──────▼──┐ ┌─────▼────┐ ┌──▼──────────┐
                         │PostgreSQL│ │ML Engine │ │Audit Logger │
                         │(Port 5432)│ │(XGBoost) │ │(Middleware) │
                         └─────────┘ └──────────┘ └─────────────┘
```

---

## Component Details

### Backend (FastAPI)

The backend is organized into clearly separated layers:

| Layer | Directory | Responsibility |
|-------|-----------|---------------|
| **Routing** | `routers/` | HTTP request handling, input validation |
| **Models** | `models/` | Database schema, ORM relationships |
| **Schemas** | `schemas/` | API contract definitions (Pydantic) |
| **Utils** | `utils/` | JWT, hashing, RBAC dependencies |
| **Middleware** | `middleware/` | Audit logging for compliance |
| **Services** | `services/` | Business logic (future expansion) |

**Router Registry (`main.py`):**
- `auth.router` – User registration, login, consent
- `academic.router` – Academic data CRUD
- `risk.router` – Risk score endpoints
- `interventions.router` – Intervention + booking + notification
- `study_plan.router` – Study plan generation + PDF
- `admin.router` – Analytics + bias audit
- `dashboard.router` – Aggregated student dashboard

### Database Schema (14 Tables)

```
Institution ◄─── User ──┬── Student ──┬── AcademicRecord
                         │             ├── Attendance
                         ├── Faculty   ├── Engagement
                         │             ├── EmotionalSurvey
                         │             ├── FinancialIndicator
                         │             ├── RiskScore
                         │             ├── Intervention
                         │             ├── CounselingBooking
                         │             └── Notification
                         └── AuditLog
```

### ML Engine

Three independent models aggregated via weighted average:

| Model | Algorithm | Weight | Input Features |
|-------|-----------|--------|---------------|
| Academic | XGBoost + LR | 45% | attendance_%, attendance_Δ, gpa_Δ, failed_count, assignment_rate, participation |
| Emotional | XGBoost | 30% | stress, motivation⁻¹, sleep⁻¹, confidence⁻¹, engagement_drop |
| Financial | Logistic Regression | 25% | financial_difficulty, att_drop_financial, gpa_drop_financial |

**Fallback:** Rule-based predictions when models haven't been trained.

**Explainability:** SHAP TreeExplainer for trained models, with rule-based factor analysis as fallback.

### Frontend (Next.js 15)

| Route | Page | Access |
|-------|------|--------|
| `/` | Landing page | Public |
| `/login` | Authentication | Public |
| `/register/student` | Student registration | Public |
| `/register/faculty` | Faculty registration | Public |
| `/dashboard/student` | Student dashboard | Student |
| `/dashboard/faculty` | Faculty dashboard | Faculty |
| `/dashboard/counselor` | Counselor dashboard | Counselor |
| `/dashboard/admin` | Admin dashboard | Admin |
| `/self-assessment` | Emotional survey | Student |
| `/study-plan` | Study plan generator | Student |
| `/booking` | Counseling booking | Student |
| `/transparency` | Model transparency | Public |

---

## Security Architecture

```
Request → Nginx → FastAPI Middleware (Audit) → Route Handler
                                                    │
                                        ┌───────────▼──────────┐
                                        │  get_current_user()  │
                                        │  (JWT Validation)    │
                                        └───────────┬──────────┘
                                                    │
                                        ┌───────────▼──────────┐
                                        │  require_role()      │
                                        │  (RBAC Check)        │
                                        └──────────────────────┘
```

- **JWT tokens** signed with HS256 (configurable)
- **bcrypt** password hashing with automatic salt
- **RBAC** enforced at the dependency level
- **CORS** restricted to configured origins
- **Audit trail** on all sensitive endpoints

---

## Data Flow: Risk Computation

```
1. Data Collection
   ├── Faculty enters: attendance, assignments, engagement
   ├── System records: GPA, failed subjects
   └── Student submits: emotional survey, financial indicator

2. Feature Engineering
   ├── compute_attendance_delta(history, window=3)
   ├── compute_gpa_delta(current, previous)
   ├── compute_engagement_drop(ratings)
   └── build_*_features() → Feature vectors

3. Model Prediction
   ├── AcademicRiskModel.predict_proba(features) → 0-1
   ├── EmotionalRiskModel.predict_proba(features) → 0-1
   └── FinancialRiskModel.predict_proba(features) → 0-1

4. Risk Aggregation
   └── weighted_avg = 0.45*academic + 0.30*emotional + 0.25*financial

5. Classification
   ├── < 0.4 → Low
   ├── 0.4-0.7 → Medium
   └── > 0.7 → High

6. Explanation Generation
   ├── SHAP values (if trained model)
   └── Rule-based factor analysis (fallback)

7. Early Warning Check
   └── Trigger alerts if thresholds exceeded
```

---

## Deployment Architecture

### Production (Docker Compose)

- **PostgreSQL 16** with persistent volume
- **FastAPI** with Uvicorn workers
- **Next.js** standalone build
- **Nginx** reverse proxy
- Health checks on all services
- ML models mounted as shared volume
