"""Gradiora Backend – Academic Record & Attendance Models."""

import uuid
from datetime import datetime, timezone, date
from sqlalchemy import String, Float, Integer, Boolean, DateTime, Date, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class AcademicRecord(Base):
    """Stores GPA, failed subjects, and assignment submission data per semester."""

    __tablename__ = "academic_records"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("students.id"), nullable=False, index=True
    )
    semester: Mapped[int] = mapped_column(Integer, nullable=False)
    year: Mapped[int] = mapped_column(Integer, nullable=False)
    current_gpa: Mapped[float] = mapped_column(Float, nullable=False)
    previous_gpa: Mapped[float | None] = mapped_column(Float, nullable=True)
    failed_subjects_count: Mapped[int] = mapped_column(Integer, default=0)
    assignment_submission_rate: Mapped[float] = mapped_column(Float, default=100.0)
    recorded_date: Mapped[date] = mapped_column(Date, default=date.today)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    # Relationships
    student = relationship("Student", back_populates="academic_records")


class Attendance(Base):
    """Monthly attendance percentage tracking with sudden drop detection."""

    __tablename__ = "attendance"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("students.id"), nullable=False, index=True
    )
    month: Mapped[int] = mapped_column(Integer, nullable=False)
    year: Mapped[int] = mapped_column(Integer, nullable=False)
    attendance_percentage: Mapped[float] = mapped_column(Float, nullable=False)
    sudden_drop_flag: Mapped[bool] = mapped_column(Boolean, default=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    # Relationships
    student = relationship("Student", back_populates="attendance_records")
