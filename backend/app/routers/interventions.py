"""Gradiora Backend – Intervention & Booking Router."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from app.database import get_db
from app.models.user import User, Student, UserRole
from app.models.intervention import (
    Intervention, CounselingBooking, Notification,
    InterventionStatus, BookingStatus,
)
from app.models.risk import RiskScore
from app.schemas.risk import (
    InterventionCreate, InterventionUpdate, InterventionResponse,
    BookingCreate, BookingUpdate, BookingResponse,
    NotificationResponse,
)
from app.utils.security import get_current_user, require_role

router = APIRouter(tags=["Interventions & Bookings"])


# --- Interventions ---

@router.post("/interventions", response_model=InterventionResponse, status_code=201)
async def create_intervention(
    data: InterventionCreate,
    current_user: User = Depends(require_role("faculty", "counselor", "admin")),
    db: AsyncSession = Depends(get_db),
):
    """Faculty/Counselor: create a new intervention for a student."""
    # Get current risk level for risk_before tracking
    risk_result = await db.execute(
        select(RiskScore)
        .where(RiskScore.student_id == data.student_id)
        .order_by(desc(RiskScore.year), desc(RiskScore.month))
        .limit(1)
    )
    current_risk = risk_result.scalar_one_or_none()

    intervention = Intervention(
        student_id=data.student_id,
        created_by_user_id=current_user.id,
        intervention_type=data.intervention_type,
        observations=data.observations,
        risk_before=current_risk.risk_level if current_risk else None,
    )
    db.add(intervention)
    await db.flush()

    # Create notification for the student
    student_result = await db.execute(
        select(Student).where(Student.id == data.student_id)
    )
    student = student_result.scalar_one_or_none()
    if student:
        notification = Notification(
            user_id=student.user_id,
            title="New Intervention Created",
            message=f"A {data.intervention_type} intervention has been created for you by {current_user.full_name}.",
            notification_type="info",
        )
        db.add(notification)

    return intervention


@router.patch("/interventions/{intervention_id}", response_model=InterventionResponse)
async def update_intervention(
    intervention_id: str,
    data: InterventionUpdate,
    current_user: User = Depends(require_role("faculty", "counselor", "admin")),
    db: AsyncSession = Depends(get_db),
):
    """Update intervention status or observations."""
    result = await db.execute(
        select(Intervention).where(Intervention.id == intervention_id)
    )
    intervention = result.scalar_one_or_none()
    if not intervention:
        raise HTTPException(status_code=404, detail="Intervention not found")

    if data.status:
        intervention.status = data.status
    if data.observations:
        intervention.observations = data.observations
    if data.risk_after:
        intervention.risk_after = data.risk_after

    db.add(intervention)
    await db.flush()
    return intervention


@router.get("/interventions/student/{student_id}", response_model=list[InterventionResponse])
async def get_student_interventions(
    student_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get intervention history for a student."""
    if current_user.role == UserRole.STUDENT.value:
        student_result = await db.execute(
            select(Student).where(Student.user_id == current_user.id)
        )
        student = student_result.scalar_one_or_none()
        if not student or student.id != student_id:
            raise HTTPException(status_code=403, detail="Access denied")

    result = await db.execute(
        select(Intervention)
        .where(Intervention.student_id == student_id)
        .order_by(desc(Intervention.created_at))
    )
    return result.scalars().all()


# --- Counseling Bookings ---

@router.post("/bookings", response_model=BookingResponse, status_code=201)
async def create_booking(
    data: BookingCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Student: book a support session."""
    if current_user.role != UserRole.STUDENT.value:
        raise HTTPException(status_code=403, detail="Only students can create bookings")

    student_result = await db.execute(
        select(Student).where(Student.user_id == current_user.id)
    )
    student = student_result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")

    booking = CounselingBooking(
        student_id=student.id,
        support_type=data.support_type,
        preferred_datetime=data.preferred_datetime,
        notes=data.notes,
    )
    db.add(booking)
    await db.flush()

    # Notify all faculty/counselor/admin users about the new booking request
    support_label = {
        "academic_mentor": "Academic Mentor",
        "counselor": "Counselor",
        "financial_aid": "Financial Aid Officer",
    }.get(data.support_type, data.support_type)

    staff_result = await db.execute(
        select(User).where(
            User.role.in_(["faculty", "counselor", "admin"]),
            User.is_active == True,  # noqa: E712
        )
    )
    staff_users = staff_result.scalars().all()
    for staff in staff_users:
        notification = Notification(
            user_id=staff.id,
            title="New Support Session Requested",
            message=(
                f"{current_user.full_name} has requested a {support_label} session."
                + (f" Preferred time: {data.preferred_datetime.strftime('%d %b %Y %H:%M')}" if data.preferred_datetime else "")
                + (f". Notes: {data.notes}" if data.notes else "")
            ),
            notification_type="alert",
        )
        db.add(notification)

    return booking


@router.patch("/bookings/{booking_id}", response_model=BookingResponse)
async def update_booking_status(
    booking_id: str,
    data: BookingUpdate,
    current_user: User = Depends(require_role("faculty", "counselor", "admin")),
    db: AsyncSession = Depends(get_db),
):
    """Faculty/Counselor: update booking status."""
    result = await db.execute(
        select(CounselingBooking).where(CounselingBooking.id == booking_id)
    )
    booking = result.scalar_one_or_none()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    booking.status = data.status
    db.add(booking)
    await db.flush()
    return booking


@router.get("/bookings/me", response_model=list[BookingResponse])
async def get_my_bookings(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get bookings for the current student."""
    student_result = await db.execute(
        select(Student).where(Student.user_id == current_user.id)
    )
    student = student_result.scalar_one_or_none()
    if not student:
        return []

    result = await db.execute(
        select(CounselingBooking)
        .where(CounselingBooking.student_id == student.id)
        .order_by(desc(CounselingBooking.created_at))
    )
    return result.scalars().all()


# --- Notifications ---

@router.get("/notifications", response_model=list[NotificationResponse])
async def get_notifications(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get notifications for the current user."""
    result = await db.execute(
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .order_by(desc(Notification.created_at))
        .limit(50)
    )
    return result.scalars().all()


@router.patch("/notifications/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark a notification as read."""
    result = await db.execute(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.user_id == current_user.id,
        )
    )
    notification = result.scalar_one_or_none()
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")

    notification.is_read = True
    db.add(notification)
    return {"message": "Marked as read"}
