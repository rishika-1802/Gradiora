"""Gradiora Backend – Risk Score Model (Time-Series)."""

import uuid
from datetime import datetime, timezone
from sqlalchemy import String, Float, Integer, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class RiskScore(Base):
    """Time-series risk scores per student with explainability data."""

    __tablename__ = "risk_scores"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("students.id"), nullable=False, index=True
    )

    # Individual risk probabilities (0-1)
    academic_risk: Mapped[float] = mapped_column(Float, default=0.0)
    emotional_risk: Mapped[float] = mapped_column(Float, default=0.0)
    financial_risk: Mapped[float] = mapped_column(Float, default=0.0)

    # Aggregated overall dropout risk (0-1)
    overall_risk: Mapped[float] = mapped_column(Float, default=0.0)

    # Classification: low, medium, high
    risk_level: Mapped[str] = mapped_column(String(20), default="low")

    # Primary risk type: academic, emotional, financial, mixed
    risk_type: Mapped[str] = mapped_column(String(20), default="academic")

    # SHAP-based explanation stored as JSON
    # Example: {"top_factors": [...], "shap_values": {...}}
    explanation: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    # Plain-language summary
    explanation_text: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Time tracking
    month: Mapped[int] = mapped_column(Integer, nullable=False)
    year: Mapped[int] = mapped_column(Integer, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    # Relationships
    student = relationship("Student", back_populates="risk_scores")
