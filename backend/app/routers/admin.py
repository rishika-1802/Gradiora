"""Gradiora Backend – Admin Analytics Router."""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.database import get_db
from app.models.user import User, Student
from app.models.risk import RiskScore
from app.models.intervention import Intervention, InterventionStatus, AuditLog
from app.schemas.risk import AdminAnalyticsResponse
from app.utils.security import require_role

router = APIRouter(prefix="/admin", tags=["Admin Analytics"])


@router.get("/institution-analytics", response_model=AdminAnalyticsResponse)
async def get_analytics(
    current_user: User = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db),
):
    """Admin: get institution-wide analytics."""
    # Filter by user's institution
    query = select(Student.id).join(User, Student.user_id == User.id)
    if current_user.institution_id:
        query = query.where(User.institution_id == current_user.institution_id)
        
    all_students = await db.execute(query)
    student_ids = [row[0] for row in all_students.all()]
    total_students = len(student_ids)

    high_risk = 0
    medium_risk = 0
    low_risk = 0

    for sid in student_ids:
        latest = await db.execute(
            select(RiskScore)
            .where(RiskScore.student_id == sid)
            .order_by(RiskScore.year.desc(), RiskScore.month.desc())
            .limit(1)
        )
        risk = latest.scalar_one_or_none()
        if risk:
            if risk.risk_level == "high":
                high_risk += 1
            elif risk.risk_level == "medium":
                medium_risk += 1
            else:
                low_risk += 1

    # Intervention success rate
    total_interventions = await db.execute(select(func.count(Intervention.id)))
    total_int = total_interventions.scalar() or 0

    resolved_interventions = await db.execute(
        select(func.count(Intervention.id)).where(
            Intervention.status == InterventionStatus.RESOLVED.value
        )
    )
    resolved_int = resolved_interventions.scalar() or 0

    success_rate = (resolved_int / total_int * 100) if total_int > 0 else 0.0

    # Department breakdown
    dept_query = select(Student.department, func.count(Student.id)).join(User, Student.user_id == User.id)
    if current_user.institution_id:
        dept_query = dept_query.where(User.institution_id == current_user.institution_id)
    dept_query = dept_query.group_by(Student.department)
    
    dept_result = await db.execute(dept_query)
    department_breakdown = [
        {"department": dept, "count": count}
        for dept, count in dept_result.all()
    ]

    return AdminAnalyticsResponse(
        total_students=total_students,
        high_risk_count=high_risk,
        medium_risk_count=medium_risk,
        low_risk_count=low_risk,
        intervention_success_rate=round(success_rate, 1),
        department_breakdown=department_breakdown,
        retention_rate=None,
    )


@router.get("/audit-logs")
async def get_audit_logs(
    limit: int = 100,
    current_user: User = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db),
):
    """Admin: get recent audit logs."""
    result = await db.execute(
        select(AuditLog)
        .order_by(AuditLog.created_at.desc())
        .limit(limit)
    )
    logs = result.scalars().all()
    return [
        {
            "id": log.id,
            "user_id": log.user_id,
            "action": log.action,
            "resource_type": log.resource_type,
            "resource_id": log.resource_id,
            "details": log.details,
            "ip_address": log.ip_address,
            "created_at": log.created_at.isoformat() if log.created_at else None,
        }
        for log in logs
    ]


@router.get("/bias-audit")
async def get_bias_audit(
    current_user: User = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db),
):
    """Admin: get bias monitoring data — prediction rates across departments."""
    departments_result = await db.execute(
        select(Student.department).distinct()
    )
    departments = [row[0] for row in departments_result.all()]

    bias_data = []
    for dept in departments:
        # Get students in department
        students_result = await db.execute(
            select(Student.id).where(Student.department == dept)
        )
        student_ids = [row[0] for row in students_result.all()]

        if not student_ids:
            continue

        # Get latest risk scores
        high_count = 0
        total = 0
        for sid in student_ids:
            latest = await db.execute(
                select(RiskScore)
                .where(RiskScore.student_id == sid)
                .order_by(RiskScore.year.desc(), RiskScore.month.desc())
                .limit(1)
            )
            risk = latest.scalar_one_or_none()
            if risk:
                total += 1
                if risk.risk_level == "high":
                    high_count += 1

        bias_data.append({
            "department": dept,
            "total_students": len(student_ids),
            "scored_students": total,
            "high_risk_count": high_count,
            "high_risk_rate": round(high_count / total * 100, 1) if total > 0 else 0,
        })

    return {"departments": bias_data}
