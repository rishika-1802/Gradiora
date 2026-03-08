"""Gradiora Backend – Student APIs."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from app.database import get_db
from app.models.user import User, Student, UserRole
from app.models.academic import AcademicRecord, Attendance
from app.models.risk import RiskScore
from app.utils.security import get_current_user

router = APIRouter(prefix="/student", tags=["Student"])

async def _get_student(user: User, db: AsyncSession) -> Student:
    if user.role != UserRole.STUDENT.value:
        raise HTTPException(status_code=403, detail="Students only")
    result = await db.execute(select(Student).where(Student.user_id == user.id))
    student = result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
    return student

@router.get("/profile")
async def get_student_profile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    student = await _get_student(current_user, db)
    return {
        "id": current_user.id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "department": student.department,
        "semester": student.semester,
        "year_of_study": student.year_of_study,
        "register_number": student.register_number,
    }

@router.get("/gpa-trend")
async def get_gpa_trend(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    student = await _get_student(current_user, db)
    result = await db.execute(
        select(AcademicRecord)
        .where(AcademicRecord.student_id == student.id)
        .order_by(desc(AcademicRecord.year), desc(AcademicRecord.semester))
        .limit(8)
    )
    records = result.scalars().all()
    return [
        {
            "semester": r.semester,
            "year": r.year,
            "gpa": r.current_gpa,
            "failed_subjects": r.failed_subjects_count,
            "assignment_rate": r.assignment_submission_rate,
        }
        for r in reversed(records)
    ]

@router.get("/risk-trend")
async def get_risk_trend(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    student = await _get_student(current_user, db)
    result = await db.execute(
        select(RiskScore)
        .where(RiskScore.student_id == student.id)
        .order_by(desc(RiskScore.year), desc(RiskScore.month))
        .limit(12)
    )
    scores = result.scalars().all()
    return [
        {
            "month": r.month,
            "year": r.year,
            "overall_risk": r.overall_risk,
            "risk_level": r.risk_level,
            "academic_risk": r.academic_risk,
            "emotional_risk": r.emotional_risk,
            "financial_risk": r.financial_risk,
        }
        for r in reversed(scores)
    ]

@router.get("/study-plan")
async def get_study_plan(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    student = await _get_student(current_user, db)
    return {
        "total_hours": 0,
        "weekly_schedule": []
    }

from app.schemas.academic import EmotionalSurveyCreate
from app.routers.academic import submit_emotional_survey

@router.post("/self-assessment")
async def student_self_assessment(
    data: EmotionalSurveyCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await submit_emotional_survey(data=data, current_user=current_user, db=db)
