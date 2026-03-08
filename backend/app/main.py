"""Gradiora Backend – FastAPI Application Entry Point."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.middleware.audit import AuditMiddleware
from app.routers import auth, academic, risk, interventions, study_plan, admin, dashboard, student, faculty, counselor, notifications

settings = get_settings()

app = FastAPI(
    title="Gradiora API",
    description="Student Success & Early Support System – API",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.backend_cors_origins.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Audit logging
app.add_middleware(AuditMiddleware)

# API v1 routers
API_PREFIX = "/api/v1"
app.include_router(auth.router, prefix=API_PREFIX)
app.include_router(academic.router, prefix=API_PREFIX)
app.include_router(risk.router, prefix=API_PREFIX)
app.include_router(interventions.router, prefix=API_PREFIX)
app.include_router(study_plan.router, prefix=API_PREFIX)
app.include_router(admin.router, prefix=API_PREFIX)
app.include_router(dashboard.router, prefix=API_PREFIX)
app.include_router(student.router, prefix=API_PREFIX)
app.include_router(faculty.router, prefix=API_PREFIX)
app.include_router(counselor.router, prefix=API_PREFIX)
app.include_router(notifications.router, prefix=API_PREFIX)


@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "gradiora-api", "version": "1.0.0"}


@app.on_event("startup")
async def startup():
    """Application startup: create tables if needed."""
    from app.database import engine, Base
    # Import all models to register them
    import app.models  # noqa: F401
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


@app.on_event("shutdown")
async def shutdown():
    """Application shutdown: dispose engine."""
    from app.database import engine
    await engine.dispose()
