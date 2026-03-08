"""Gradiora Backend – Engagement, Emotional Survey & Financial Models."""

import uuid
from datetime import datetime, timezone, date
from sqlalchemy import String, Float, Integer, Boolean, DateTime, Date, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class Engagement(Base):
    """Faculty-entered participation rating and behavior concern per student."""

    __tablename__ = "engagement"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("students.id"), nullable=False, index=True
    )
    faculty_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("faculty.id"), nullable=True
    )
    participation_rating: Mapped[int] = mapped_column(Integer, nullable=False)  # 1-5
    behavior_concern: Mapped[bool] = mapped_column(Boolean, default=False)
    recorded_date: Mapped[date] = mapped_column(Date, default=date.today)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    # Relationships
    student = relationship("Student", back_populates="engagement_records")


class EmotionalSurvey(Base):
    """Monthly voluntary student self-assessment (privacy-safe)."""

    __tablename__ = "emotional_surveys"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("students.id"), nullable=False, index=True
    )
    stress_level: Mapped[int] = mapped_column(Integer, nullable=False)  # 1-10
    motivation_level: Mapped[int] = mapped_column(Integer, nullable=False)  # 1-10
    academic_confidence: Mapped[int] = mapped_column(Integer, nullable=False)  # 1-10
    sleep_quality: Mapped[int] = mapped_column(Integer, nullable=False)  # 1-10
    month: Mapped[int] = mapped_column(Integer, nullable=False)
    year: Mapped[int] = mapped_column(Integer, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    # Relationships
    student = relationship("Student", back_populates="emotional_surveys")


class FinancialIndicator(Base):
    """Student financial stress indicator (binary, consent-gated)."""

    __tablename__ = "financial_indicators"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("students.id"), nullable=False, index=True
    )
    has_financial_difficulty: Mapped[bool] = mapped_column(Boolean, nullable=False)
    working_part_time: Mapped[bool | None] = mapped_column(Boolean, nullable=True, default=False)
    work_hours: Mapped[int | None] = mapped_column(Integer, nullable=True, default=0)
    tuition_difficulty: Mapped[int | None] = mapped_column(Integer, nullable=True, default=1)
    scholarship_dependent: Mapped[bool | None] = mapped_column(Boolean, nullable=True, default=False)
    financial_pressure_study_impact: Mapped[int | None] = mapped_column(Integer, nullable=True, default=1)
    semester: Mapped[int] = mapped_column(Integer, nullable=False)
    year: Mapped[int] = mapped_column(Integer, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    # Relationships
    student = relationship("Student", back_populates="financial_indicators")
