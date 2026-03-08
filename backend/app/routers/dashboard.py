"""Gradiora Backend – Student Dashboard Router."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from app.database import get_db
from app.models.user import User, Student, UserRole
from app.models.academic import AcademicRecord, Attendance
from app.models.engagement import EmotionalSurvey, FinancialIndicator
from app.models.risk import RiskScore
from app.models.intervention import CounselingBooking
from app.schemas.risk import StudentDashboardResponse, RiskScoreResponse, BookingResponse
from app.utils.security import get_current_user

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/student", response_model=StudentDashboardResponse)
async def get_student_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get comprehensive student dashboard data."""
    if current_user.role != UserRole.STUDENT.value:
        raise HTTPException(status_code=403, detail="Students only")

    student_result = await db.execute(
        select(Student).where(Student.user_id == current_user.id)
    )
    student = student_result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")

    # Risk trend
    risk_result = await db.execute(
        select(RiskScore)
        .where(RiskScore.student_id == student.id)
        .order_by(RiskScore.year.desc(), RiskScore.month.desc())
        .limit(12)
    )
    risk_scores = risk_result.scalars().all()

    # Academic trend
    academic_result = await db.execute(
        select(AcademicRecord)
        .where(AcademicRecord.student_id == student.id)
        .order_by(AcademicRecord.year.desc(), AcademicRecord.semester.desc())
        .limit(8)
    )
    academic_records = academic_result.scalars().all()
    academic_trend = [
        {
            "semester": r.semester,
            "year": r.year,
            "gpa": r.current_gpa,
            "failed_subjects": r.failed_subjects_count,
            "assignment_rate": r.assignment_submission_rate,
        }
        for r in reversed(academic_records)
    ]

    # Attendance trend
    attendance_result = await db.execute(
        select(Attendance)
        .where(Attendance.student_id == student.id)
        .order_by(Attendance.year.desc(), Attendance.month.desc())
        .limit(12)
    )
    attendance_records = attendance_result.scalars().all()
    attendance_trend = [
        {
            "month": r.month,
            "year": r.year,
            "percentage": r.attendance_percentage,
            "sudden_drop": r.sudden_drop_flag,
        }
        for r in reversed(attendance_records)
    ]

    # Emotional trend
    emotional_result = await db.execute(
        select(EmotionalSurvey)
        .where(EmotionalSurvey.student_id == student.id)
        .order_by(EmotionalSurvey.year.desc(), EmotionalSurvey.month.desc())
        .limit(12)
    )
    emotional_records = emotional_result.scalars().all()
    emotional_trend = [
        {
            "month": r.month,
            "year": r.year,
            "stress": r.stress_level,
            "motivation": r.motivation_level,
            "confidence": r.academic_confidence,
            "sleep": r.sleep_quality,
        }
        for r in reversed(emotional_records)
    ]

    # Upcoming bookings
    booking_result = await db.execute(
        select(CounselingBooking)
        .where(CounselingBooking.student_id == student.id)
        .order_by(CounselingBooking.created_at.desc())
        .limit(5)
    )
    bookings = booking_result.scalars().all()

    # Financial indicator
    from datetime import datetime, timezone
    now = datetime.now(timezone.utc)
    current_year = now.year
    current_sem = student.semester
    
    financial_result = await db.execute(
        select(FinancialIndicator)
        .where(FinancialIndicator.student_id == student.id,
               FinancialIndicator.semester == current_sem,
               FinancialIndicator.year == current_year)
        .limit(1)
    )
    fin_submitted = financial_result.scalar_one_or_none() is not None

    return StudentDashboardResponse(
        user={
            "id": current_user.id,
            "full_name": current_user.full_name,
            "email": current_user.email,
            "department": student.department,
            "semester": student.semester,
            "year_of_study": student.year_of_study,
        },
        risk_current=risk_scores[0] if risk_scores else None,
        risk_trend=list(reversed(risk_scores)),
        academic_trend=academic_trend,
        attendance_trend=attendance_trend,
        emotional_trend=emotional_trend,
        financial_indicator_submitted=fin_submitted,
        upcoming_bookings=bookings,
    )
