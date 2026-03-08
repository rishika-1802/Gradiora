"""Gradiora Backend – Academic & Data Collection Schemas."""

from pydantic import BaseModel, Field
from datetime import date, datetime


# --- Academic Records ---

class AcademicRecordCreate(BaseModel):
    semester: int = Field(..., ge=1, le=12)
    year: int = Field(..., ge=2020)
    current_gpa: float = Field(..., ge=0.0, le=10.0)
    previous_gpa: float | None = Field(None, ge=0.0, le=10.0)
    failed_subjects_count: int = Field(0, ge=0)
    assignment_submission_rate: float = Field(100.0, ge=0.0, le=100.0)


class AcademicRecordResponse(BaseModel):
    id: str
    student_id: str
    semester: int
    year: int
    current_gpa: float
    previous_gpa: float | None
    failed_subjects_count: int
    assignment_submission_rate: float
    recorded_date: date
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Attendance ---

class AttendanceCreate(BaseModel):
    month: int = Field(..., ge=1, le=12)
    year: int = Field(..., ge=2020)
    attendance_percentage: float = Field(..., ge=0.0, le=100.0)


class AttendanceResponse(BaseModel):
    id: str
    student_id: str
    month: int
    year: int
    attendance_percentage: float
    sudden_drop_flag: bool
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Engagement ---

class EngagementCreate(BaseModel):
    student_id: str
    participation_rating: int = Field(..., ge=1, le=5)
    behavior_concern: bool = False


class EngagementResponse(BaseModel):
    id: str
    student_id: str
    faculty_id: str | None
    participation_rating: int
    behavior_concern: bool
    recorded_date: date
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Emotional Survey ---

class EmotionalSurveyCreate(BaseModel):
    stress_level: int = Field(..., ge=1, le=10)
    motivation_level: int = Field(..., ge=1, le=10)
    academic_confidence: int = Field(..., ge=1, le=10)
    sleep_quality: int = Field(..., ge=1, le=10)
    month: int = Field(..., ge=1, le=12)
    year: int = Field(..., ge=2020)


class EmotionalSurveyResponse(BaseModel):
    id: str
    student_id: str
    stress_level: int
    motivation_level: int
    academic_confidence: int
    sleep_quality: int
    month: int
    year: int
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Financial Indicator ---

class FinancialIndicatorCreate(BaseModel):
    has_financial_difficulty: bool
    working_part_time: bool = False
    work_hours: int = Field(0, ge=0, le=40)
    tuition_difficulty: int = Field(1, ge=1, le=5)
    scholarship_dependent: bool = False
    financial_pressure_study_impact: int = Field(1, ge=1, le=10)
    semester: int = Field(..., ge=1, le=12)
    year: int = Field(..., ge=2020)


class FinancialIndicatorResponse(BaseModel):
    id: str
    student_id: str
    has_financial_difficulty: bool
    semester: int
    year: int
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Faculty Updates ---

class FacultyAcademicUpdate(BaseModel):
    student_id: str
    attendance_percentage: float = Field(..., ge=0.0, le=100.0)
    current_gpa: float = Field(..., ge=0.0, le=10.0)
    previous_gpa: float | None = Field(None, ge=0.0, le=10.0)
    failed_subjects_count: int = Field(0, ge=0)
    assignment_submission_rate: float = Field(100.0, ge=0.0, le=100.0)
    semester: int = Field(..., ge=1, le=12)
    year: int = Field(..., ge=2020)
    month: int = Field(..., ge=1, le=12)


class FacultyEngagementUpdate(BaseModel):
    student_id: str
    participation_rating: int = Field(..., ge=1, le=5)
    behavior_concern: bool = False
