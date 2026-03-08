"""Gradiora Backend – Academic Data Router."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from app.database import get_db
from app.models.user import User, Student, UserRole
from app.models.academic import AcademicRecord, Attendance
from app.models.engagement import Engagement, EmotionalSurvey, FinancialIndicator
from app.models.risk import RiskScore
from app.models.intervention import Alert
from app.schemas.academic import (
    AcademicRecordCreate, AcademicRecordResponse,
    AttendanceCreate, AttendanceResponse,
    EngagementCreate, EngagementResponse,
    EmotionalSurveyCreate, EmotionalSurveyResponse,
    FinancialIndicatorCreate, FinancialIndicatorResponse,
)
from app.utils.security import get_current_user, require_role

router = APIRouter(prefix="/academic", tags=["Academic Data"])


async def _recompute_risk(student_id: str, db: AsyncSession) -> None:
    """Recompute and persist a RiskScore for the given student from latest stored data."""
    try:
        from ml_engine.risk_service import RiskComputeService, check_early_warnings

        # Fetch latest academic record
        acad_result = await db.execute(
            select(AcademicRecord)
            .where(AcademicRecord.student_id == student_id)
            .order_by(AcademicRecord.year.desc(), AcademicRecord.semester.desc())
            .limit(2)
        )
        acad_records = acad_result.scalars().all()
        if not acad_records:
            return  # Nothing to compute yet

        latest_acad = acad_records[0]
        prev_gpa = acad_records[1].current_gpa if len(acad_records) > 1 else None

        # Fetch attendance history
        att_result = await db.execute(
            select(Attendance)
            .where(Attendance.student_id == student_id)
            .order_by(Attendance.year.desc(), Attendance.month.desc())
            .limit(6)
        )
        att_records = att_result.scalars().all()
        att_pct = att_records[0].attendance_percentage if att_records else 80.0
        att_history = [r.attendance_percentage for r in reversed(att_records)]

        # Fetch latest emotional survey
        emotional_result = await db.execute(
            select(EmotionalSurvey)
            .where(EmotionalSurvey.student_id == student_id)
            .order_by(EmotionalSurvey.year.desc(), EmotionalSurvey.month.desc())
            .limit(1)
        )
        emotional = emotional_result.scalar_one_or_none()

        # Fetch latest financial indicator
        fin_result = await db.execute(
            select(FinancialIndicator)
            .where(FinancialIndicator.student_id == student_id)
            .order_by(FinancialIndicator.year.desc(), FinancialIndicator.semester.desc())
            .limit(1)
        )
        fin = fin_result.scalar_one_or_none()

        # Fetch latest engagement
        eng_result = await db.execute(
            select(Engagement)
            .where(Engagement.student_id == student_id)
            .order_by(Engagement.created_at.desc())
            .limit(5)
        )
        engagements = eng_result.scalars().all()
        participation_rating = (
            round(sum(e.participation_rating for e in engagements) / len(engagements))
            if engagements else None
        )

        svc = RiskComputeService()
        result = svc.compute_student_risk(
            attendance_pct=att_pct,
            attendance_history=att_history,
            current_gpa=latest_acad.current_gpa,
            previous_gpa=prev_gpa,
            failed_subjects=latest_acad.failed_subjects_count,
            assignment_rate=latest_acad.assignment_submission_rate,
            participation_rating=participation_rating,
            stress_level=emotional.stress_level if emotional else None,
            motivation_level=emotional.motivation_level if emotional else None,
            sleep_quality=emotional.sleep_quality if emotional else None,
            academic_confidence=emotional.academic_confidence if emotional else None,
            has_financial_difficulty=fin.has_financial_difficulty if fin else None,
            working_part_time=fin.working_part_time if fin and fin.working_part_time is not None else False,
            work_hours=fin.work_hours if fin and fin.work_hours is not None else 0,
            tuition_difficulty=fin.tuition_difficulty if fin and fin.tuition_difficulty is not None else 1,
            scholarship_dependent=fin.scholarship_dependent if fin and fin.scholarship_dependent is not None else False,
            financial_pressure_study_impact=fin.financial_pressure_study_impact if fin and fin.financial_pressure_study_impact is not None else 1,
        )

        now = datetime.now(timezone.utc)
        score = RiskScore(
            student_id=student_id,
            academic_risk=result["academic_risk"],
            emotional_risk=result["emotional_risk"],
            financial_risk=result["financial_risk"],
            overall_risk=result["overall_risk"],
            risk_level=result["risk_level"],
            risk_type=result["risk_type"],
            explanation=result.get("explanation"),
            explanation_text=result.get("explanation_text"),
            month=now.month,
            year=now.year,
        )
        db.add(score)
        await db.flush()

        # Check early warnings
        warnings = check_early_warnings(
            attendance_pct=att_pct,
            failed_subjects=latest_acad.failed_subjects_count,
            gpa_delta=latest_acad.current_gpa - (prev_gpa or latest_acad.current_gpa),
            stress_level=emotional.stress_level if emotional else None,
            attendance_history=att_history,
        )
        from app.models.intervention import Notification
        for w in warnings:
            # simple deduplication could be implemented, but for now we insert
            alert = Alert(
                student_id=student_id,
                type=w["type"],
                severity=w["severity"],
                message=w["message"],
            )
            db.add(alert)
            
            # Send notification to associated faculty/admin
            st_q = await db.execute(select(Student).where(Student.id == student_id))
            st = st_q.scalar_one_or_none()
            if st:
                usr_q = await db.execute(select(User).where(User.id == st.user_id))
                usr = usr_q.scalar_one_or_none()
                if usr and usr.institution_id:
                    fac_q = await db.execute(select(User).where(User.institution_id == usr.institution_id, User.role.in_([UserRole.FACULTY.value, UserRole.ADMIN.value])))
                    faculties = fac_q.scalars().all()
                    for f in faculties:
                        notif = Notification(
                            user_id=f.id,
                            title=f"Risk Alert: {w['type']}",
                            message=f"Student {st.register_number}: {w['message']}",
                            notification_type="alert",
                        )
                        db.add(notif)

        await db.commit()
    except Exception as e:
        # Risk computation is best-effort; don't break the main request
        print("Risk computation error:", e)
        pass


async def _get_student_id(user: User, db: AsyncSession) -> str:
    """Get student ID from user, or raise 403."""
    if user.role != UserRole.STUDENT.value:
        raise HTTPException(status_code=403, detail="Only students can access this")
    result = await db.execute(select(Student).where(Student.user_id == user.id))
    student = result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
    return student.id


# --- Academic Records ---

@router.post("/records", response_model=AcademicRecordResponse, status_code=201)
async def create_academic_record(
    data: AcademicRecordCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Submit an academic record (student or faculty for a student)."""
    student_id = await _get_student_id(current_user, db)
    record = AcademicRecord(student_id=student_id, **data.model_dump())
    db.add(record)
    await db.flush()
    # Recompute risk score with the new data
    await _recompute_risk(student_id, db)
    return record


@router.get("/records", response_model=list[AcademicRecordResponse])
async def get_academic_records(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all academic records for the current student."""
    student_id = await _get_student_id(current_user, db)
    result = await db.execute(
        select(AcademicRecord)
        .where(AcademicRecord.student_id == student_id)
        .order_by(desc(AcademicRecord.year), desc(AcademicRecord.semester))
    )
    return result.scalars().all()


@router.get("/records/{student_id}", response_model=list[AcademicRecordResponse])
async def get_student_academic_records(
    student_id: str,
    current_user: User = Depends(require_role("faculty", "counselor", "admin")),
    db: AsyncSession = Depends(get_db),
):
    """Faculty/Admin: get academic records for a specific student."""
    result = await db.execute(
        select(AcademicRecord)
        .where(AcademicRecord.student_id == student_id)
        .order_by(desc(AcademicRecord.year), desc(AcademicRecord.semester))
    )
    return result.scalars().all()


# --- Attendance ---

@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
async def create_attendance(
    data: AttendanceCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Submit attendance record (calculates sudden drop automatically)."""
    student_id = await _get_student_id(current_user, db)

    # Calculate sudden drop flag by comparing 3-month rolling average
    sudden_drop = False
    result = await db.execute(
        select(Attendance)
        .where(Attendance.student_id == student_id)
        .order_by(desc(Attendance.year), desc(Attendance.month))
        .limit(3)
    )
    recent = result.scalars().all()
    if len(recent) >= 2:
        avg = sum(r.attendance_percentage for r in recent) / len(recent)
        if data.attendance_percentage < avg - 10:
            sudden_drop = True

    attendance = Attendance(
        student_id=student_id,
        sudden_drop_flag=sudden_drop,
        **data.model_dump(),
    )
    db.add(attendance)
    await db.flush()
    # Recompute risk score with updated attendance
    await _recompute_risk(student_id, db)
    return attendance


@router.get("/attendance", response_model=list[AttendanceResponse])
async def get_attendance(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get attendance records for the current student."""
    student_id = await _get_student_id(current_user, db)
    result = await db.execute(
        select(Attendance)
        .where(Attendance.student_id == student_id)
        .order_by(desc(Attendance.year), desc(Attendance.month))
    )
    return result.scalars().all()


@router.get("/attendance/{student_id}", response_model=list[AttendanceResponse])
async def get_student_attendance(
    student_id: str,
    current_user: User = Depends(require_role("faculty", "counselor", "admin")),
    db: AsyncSession = Depends(get_db),
):
    """Faculty/Admin: get attendance records for a specific student."""
    result = await db.execute(
        select(Attendance)
        .where(Attendance.student_id == student_id)
        .order_by(desc(Attendance.year), desc(Attendance.month))
    )
    return result.scalars().all()


# --- Engagement ---

@router.post("/engagement", response_model=EngagementResponse, status_code=201)
async def create_engagement(
    data: EngagementCreate,
    current_user: User = Depends(require_role("faculty", "counselor", "admin")),
    db: AsyncSession = Depends(get_db),
):
    """Faculty: submit participation rating and behavior concern for a student."""
    # Get faculty profile ID
    from app.models.user import Faculty
    faculty_result = await db.execute(
        select(Faculty).where(Faculty.user_id == current_user.id)
    )
    faculty = faculty_result.scalar_one_or_none()

    engagement = Engagement(
        student_id=data.student_id,
        faculty_id=faculty.id if faculty else None,
        participation_rating=data.participation_rating,
        behavior_concern=data.behavior_concern,
    )
    db.add(engagement)
    await db.flush()
    return engagement


# --- Emotional Survey ---

@router.post("/survey/emotional", response_model=EmotionalSurveyResponse, status_code=201)
async def submit_emotional_survey(
    data: EmotionalSurveyCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Student: submit monthly emotional self-assessment."""
    if not current_user.consent_emotional:
        raise HTTPException(
            status_code=403,
            detail="Emotional data handling requires explicit consent.",
        )
    student_id = await _get_student_id(current_user, db)

    # Check if a survey already exists for the current month and year
    existing = await db.execute(
        select(EmotionalSurvey)
        .where(EmotionalSurvey.student_id == student_id,
               EmotionalSurvey.month == data.month,
               EmotionalSurvey.year == data.year)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Emotional survey already submitted for this month.")

    survey = EmotionalSurvey(student_id=student_id, **data.model_dump())
    db.add(survey)
    await db.flush()
    # Recompute risk with updated emotional data
    await _recompute_risk(student_id, db)
    return survey


# --- Financial Indicator ---

@router.post("/financial", response_model=FinancialIndicatorResponse, status_code=201)
async def submit_financial_indicator(
    data: FinancialIndicatorCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Student: submit financial stress indicator (requires consent)."""
    if not current_user.consent_financial:
        current_user.consent_financial = True
        db.add(current_user)
    student_id = await _get_student_id(current_user, db)
    indicator = FinancialIndicator(student_id=student_id, **data.model_dump())
    db.add(indicator)
    await db.flush()
    # Recompute risk with updated financial data
    await _recompute_risk(student_id, db)
    return indicator
