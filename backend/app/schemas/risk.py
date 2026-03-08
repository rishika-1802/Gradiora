"""Gradiora Backend – Risk, Intervention & Booking Schemas."""

from pydantic import BaseModel, Field
from datetime import datetime


# --- Risk Scores ---

class RiskScoreResponse(BaseModel):
    id: str
    student_id: str
    academic_risk: float
    emotional_risk: float
    financial_risk: float
    overall_risk: float
    risk_level: str
    risk_type: str
    explanation: dict | None
    explanation_text: str | None
    month: int
    year: int
    created_at: datetime

    model_config = {"from_attributes": True}


class RiskExplanationResponse(BaseModel):
    student_id: str
    overall_risk: float
    risk_level: str
    risk_type: str
    top_factors: list[dict]
    shap_values: dict | None
    explanation_text: str


# --- Interventions ---

class InterventionCreate(BaseModel):
    student_id: str
    intervention_type: str = Field(..., pattern="^(academic|emotional|financial|general)$")
    observations: str | None = None


class InterventionUpdate(BaseModel):
    status: str | None = Field(None, pattern="^(pending|ongoing|resolved)$")
    observations: str | None = None
    risk_after: str | None = None


class InterventionResponse(BaseModel):
    id: str
    student_id: str
    created_by_user_id: str
    intervention_type: str
    status: str
    observations: str | None
    risk_before: str | None
    risk_after: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Counseling Booking ---

class BookingCreate(BaseModel):
    support_type: str = Field(..., pattern="^(academic_mentor|counselor|financial_aid)$")
    preferred_datetime: datetime | None = None
    notes: str | None = None


class BookingUpdate(BaseModel):
    status: str = Field(..., pattern="^(requested|confirmed|completed|cancelled)$")


class BookingResponse(BaseModel):
    id: str
    student_id: str
    support_type: str
    status: str
    preferred_datetime: datetime | None
    notes: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Notifications ---

class NotificationResponse(BaseModel):
    id: str
    user_id: str
    title: str
    message: str
    is_read: bool
    notification_type: str
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Study Plan ---

class StudyPlanRequest(BaseModel):
    weak_subjects: list[str] = Field(..., min_length=1)
    available_hours_per_week: float = Field(..., gt=0, le=80)


class StudyPlanResponse(BaseModel):
    weekly_schedule: list[dict]
    total_hours: float
    subjects: list[str]
    pdf_url: str | None = None


# --- Dashboard ---

class StudentDashboardResponse(BaseModel):
    user: dict
    risk_current: RiskScoreResponse | None
    risk_trend: list[RiskScoreResponse]
    academic_trend: list[dict]
    attendance_trend: list[dict]
    emotional_trend: list[dict]
    financial_indicator_submitted: bool | None = None
    upcoming_bookings: list[BookingResponse]


class FacultyStudentCard(BaseModel):
    student_id: str
    full_name: str
    register_number: str
    department: str
    overall_risk: float
    risk_level: str
    risk_trend: str  # "up", "down", "stable"
    participation_rating: int | None
    behavior_concern: bool
    attendance_percentage: float | None


class AdminAnalyticsResponse(BaseModel):
    total_students: int
    high_risk_count: int
    medium_risk_count: int
    low_risk_count: int
    intervention_success_rate: float
    department_breakdown: list[dict]
    retention_rate: float | None
