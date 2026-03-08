"""Gradiora Backend – Institution Model (Multi-tenant)."""

import uuid
from datetime import datetime, timezone
from sqlalchemy import String, Float, Boolean, DateTime, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class Institution(Base):
    """Represents a tenant institution in the multi-tenant system."""

    __tablename__ = "institutions"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    # Configurable risk thresholds per institution
    risk_threshold_high: Mapped[float] = mapped_column(Float, default=0.7)
    risk_threshold_medium: Mapped[float] = mapped_column(Float, default=0.4)
    attendance_alert_threshold: Mapped[float] = mapped_column(Float, default=75.0)
    gpa_drop_threshold: Mapped[float] = mapped_column(Float, default=1.0)
    stress_alert_threshold: Mapped[float] = mapped_column(Float, default=7.0)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    # Relationships
    users = relationship("User", back_populates="institution")
