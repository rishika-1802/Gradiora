"""Gradiora Backend – Audit Logging Middleware."""

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from app.database import async_session_factory
from app.models.intervention import AuditLog


class AuditMiddleware(BaseHTTPMiddleware):
    """Middleware that logs API access for audit compliance."""

    # Routes that should be audit-logged
    AUDIT_PATHS = [
        "/api/v1/risk/",
        "/api/v1/interventions",
        "/api/v1/admin/",
        "/api/v1/academic/survey/",
        "/api/v1/academic/financial",
    ]

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)

        # Only log relevant routes
        path = request.url.path
        should_log = any(path.startswith(p) for p in self.AUDIT_PATHS)

        if should_log and response.status_code < 400:
            try:
                # Extract user ID from request state if set by auth
                user_id = getattr(request.state, "user_id", None)

                async with async_session_factory() as session:
                    log = AuditLog(
                        user_id=user_id,
                        action=f"{request.method} {path}",
                        resource_type=path.split("/")[3] if len(path.split("/")) > 3 else "unknown",
                        details=f"Status: {response.status_code}",
                        ip_address=request.client.host if request.client else None,
                    )
                    session.add(log)
                    await session.commit()
            except Exception:
                pass  # Audit logging should never break the request

        return response
