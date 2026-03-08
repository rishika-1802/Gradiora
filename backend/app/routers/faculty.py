"""Gradiora Backend – Faculty APIs."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.user import User, Student, Faculty
from app.models.academic import AcademicRecord, Attendance
from app.models.engagement import Engagement
from app.utils.security import get_current_user, require_role

from app.routers.risk import get_faculty_student_risks, get_student_risk_scores
from app.routers.interventions import create_intervention
from app.routers.academic import create_engagement, _recompute_risk
from app.schemas.academic import EngagementCreate, FacultyAcademicUpdate, FacultyEngagementUpdate
from app.schemas.risk import InterventionCreate

router = APIRouter(prefix="/faculty", tags=["Faculty"])

@router.get("/risk-dashboard")
async def risk_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_faculty_student_risks(current_user=current_user, db=db)

@router.get("/student-details")
async def student_details(
    student_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_student_risk_scores(student_id=student_id, current_user=current_user, db=db)

@router.post("/participation-rating")
async def participation_rating(
    data: EngagementCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await create_engagement(data=data, current_user=current_user, db=db)

@router.post("/intervention")
async def post_intervention(
    data: InterventionCreate,
    current_user: User = Depends(),
    db: AsyncSession = Depends(get_db),
):
    return await create_intervention(data=data, current_user=current_user, db=db)


@router.get("/student/{student_id}")
async def get_student_for_faculty(
    student_id: str,
    current_user: User = Depends(require_role("faculty", "counselor", "admin")),
    db: AsyncSession = Depends(get_db),
):
    # Fetch student profile details, academic records, and risk
    student_q = await db.execute(select(Student).where(Student.id == student_id))
    student = student_q.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    user_q = await db.execute(select(User).where(User.id == student.user_id))
    user = user_q.scalar_one_or_none()

    return {
        "student_id": student.id,
        "full_name": user.full_name if user else "Unknown",
        "register_number": student.register_number,
        "department": student.department,
        "year_of_study": student.year_of_study,
        "semester": student.semester,
        "college_name": student.college_name,
    }


@router.post("/update-academic")
async def update_academic(
    data: FacultyAcademicUpdate,
    current_user: User = Depends(require_role("faculty", "counselor", "admin")),
    db: AsyncSession = Depends(get_db),
):
    # 1. Store AcademicRecord
    record = AcademicRecord(
        student_id=data.student_id,
        semester=data.semester,
        year=data.year,
        current_gpa=data.current_gpa,
        previous_gpa=data.previous_gpa,
        failed_subjects_count=data.failed_subjects_count,
        assignment_submission_rate=data.assignment_submission_rate,
    )
    db.add(record)

    # 2. Store Attendance
    # Calculate sudden drop automatically
    sudden_drop = False
    result = await db.execute(
        select(Attendance)
        .where(Attendance.student_id == data.student_id)
        .order_by(Attendance.year.desc(), Attendance.month.desc())
        .limit(3)
    )
    recent = result.scalars().all()
    if len(recent) >= 2:
        avg = sum(r.attendance_percentage for r in recent) / len(recent)
        if data.attendance_percentage < avg - 10:
            sudden_drop = True

    attendance = Attendance(
        student_id=data.student_id,
        month=data.month,
        year=data.year,
        attendance_percentage=data.attendance_percentage,
        sudden_drop_flag=sudden_drop,
    )
    db.add(attendance)
    await db.flush()

    # 3. Recalculate risk and save updated score
    await _recompute_risk(data.student_id, db)
    await db.commit()

    return {"message": "Academic data updated and risk recomputed"}


@router.post("/update-engagement")
async def update_engagement(
    data: FacultyEngagementUpdate,
    current_user: User = Depends(require_role("faculty", "counselor", "admin")),
    db: AsyncSession = Depends(get_db),
):
    faculty_q = await db.execute(select(Faculty).where(Faculty.user_id == current_user.id))
    faculty = faculty_q.scalar_one_or_none()
    faculty_id = faculty.id if faculty else None

    engagement = Engagement(
        student_id=data.student_id,
        faculty_id=faculty_id,
        participation_rating=data.participation_rating,
        behavior_concern=data.behavior_concern,
    )
    db.add(engagement)
    await db.flush()

    await _recompute_risk(data.student_id, db)
    await db.commit()

    return {"message": "Engagement data updated and risk recomputed"}
