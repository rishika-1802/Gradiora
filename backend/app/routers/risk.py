"""Gradiora Backend – Risk Score & Explainability Router."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from app.database import get_db
from app.models.user import User, Student, UserRole
from app.models.risk import RiskScore
from app.schemas.risk import RiskScoreResponse, RiskExplanationResponse
from app.utils.security import get_current_user, require_role

router = APIRouter(prefix="/risk", tags=["Risk Scores"])


@router.get("/me", response_model=list[RiskScoreResponse])
async def get_my_risk_scores(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Student: get own risk score history (time-series)."""
    if current_user.role != UserRole.STUDENT.value:
        raise HTTPException(status_code=403, detail="Students only")

    student_result = await db.execute(
        select(Student).where(Student.user_id == current_user.id)
    )
    student = student_result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")

    result = await db.execute(
        select(RiskScore)
        .where(RiskScore.student_id == student.id)
        .order_by(desc(RiskScore.year), desc(RiskScore.month))
    )
    return result.scalars().all()


@router.get("/me/current", response_model=RiskScoreResponse | None)
async def get_my_current_risk(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Student: get latest risk score."""
    if current_user.role != UserRole.STUDENT.value:
        raise HTTPException(status_code=403, detail="Students only")

    student_result = await db.execute(
        select(Student).where(Student.user_id == current_user.id)
    )
    student = student_result.scalar_one_or_none()
    if not student:
        return None

    result = await db.execute(
        select(RiskScore)
        .where(RiskScore.student_id == student.id)
        .order_by(desc(RiskScore.year), desc(RiskScore.month))
        .limit(1)
    )
    return result.scalar_one_or_none()


@router.get("/faculty/students", response_model=list[dict])
async def get_faculty_student_risks(
    current_user: User = Depends(require_role("faculty", "counselor", "admin")),
    db: AsyncSession = Depends(get_db),
):
    """Faculty: get all students with their latest risk scores, sorted by risk."""
    # Get all students, filter by institution
    query = select(Student).join(User, Student.user_id == User.id)
    if current_user.institution_id:
        query = query.where(User.institution_id == current_user.institution_id)
    
    students_result = await db.execute(query)
    students = students_result.scalars().all()

    student_cards = []
    for student in students:
        # Get latest risk score
        risk_result = await db.execute(
            select(RiskScore)
            .where(RiskScore.student_id == student.id)
            .order_by(desc(RiskScore.year), desc(RiskScore.month))
            .limit(2)
        )
        risks = risk_result.scalars().all()
        latest_risk = risks[0] if risks else None

        # Determine trend
        trend = "stable"
        if len(risks) >= 2:
            if risks[0].overall_risk > risks[1].overall_risk:
                trend = "up"
            elif risks[0].overall_risk < risks[1].overall_risk:
                trend = "down"

        # Get user info
        user_result = await db.execute(select(User).where(User.id == student.user_id))
        user = user_result.scalar_one_or_none()

        student_cards.append({
            "student_id": student.id,
            "full_name": user.full_name if user else "Unknown",
            "register_number": student.register_number,
            "department": student.department,
            "overall_risk": latest_risk.overall_risk if latest_risk else 0.0,
            "risk_level": latest_risk.risk_level if latest_risk else "low",
            "risk_trend": trend,
            "participation_rating": None,
            "behavior_concern": False,
            "attendance_percentage": None,
        })

    # Sort by risk descending
    student_cards.sort(key=lambda x: x["overall_risk"], reverse=True)
    return student_cards


@router.get("/{student_id}", response_model=list[RiskScoreResponse])
async def get_student_risk_scores(
    student_id: str,
    current_user: User = Depends(require_role("faculty", "counselor", "admin")),
    db: AsyncSession = Depends(get_db),
):
    """Faculty/Counselor/Admin: get risk score history for a student."""
    result = await db.execute(
        select(RiskScore)
        .where(RiskScore.student_id == student_id)
        .order_by(desc(RiskScore.year), desc(RiskScore.month))
    )
    return result.scalars().all()


@router.get("/explain/{student_id}", response_model=RiskExplanationResponse)
async def get_risk_explanation(
    student_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get detailed SHAP-based explanation for a student's current risk."""
    # Allow students to view their own, faculty/counselor/admin to view any
    if current_user.role == UserRole.STUDENT.value:
        student_result = await db.execute(
            select(Student).where(Student.user_id == current_user.id)
        )
        student = student_result.scalar_one_or_none()
        if not student or student.id != student_id:
            raise HTTPException(status_code=403, detail="Access denied")

    result = await db.execute(
        select(RiskScore)
        .where(RiskScore.student_id == student_id)
        .order_by(desc(RiskScore.year), desc(RiskScore.month))
        .limit(1)
    )
    risk = result.scalar_one_or_none()
    if not risk:
        raise HTTPException(status_code=404, detail="No risk scores found")

    explanation = risk.explanation or {}

    return RiskExplanationResponse(
        student_id=student_id,
        overall_risk=risk.overall_risk,
        risk_level=risk.risk_level,
        risk_type=risk.risk_type,
        top_factors=explanation.get("top_factors", []),
        shap_values=explanation.get("shap_values"),
        explanation_text=risk.explanation_text or "No explanation available",
    )



