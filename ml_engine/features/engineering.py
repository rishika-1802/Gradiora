"""Gradiora ML Engine – Feature Engineering Pipeline."""

import numpy as np
import pandas as pd
from typing import Optional


def compute_attendance_delta(attendance_series: list[float], window: int = 3) -> float:
    """Compute attendance change over a rolling window (e.g., 3-month)."""
    if len(attendance_series) < 2:
        return 0.0
    recent = attendance_series[-window:] if len(attendance_series) >= window else attendance_series
    if len(recent) < 2:
        return 0.0
    return recent[-1] - recent[0]


def compute_gpa_delta(current_gpa: float, previous_gpa: Optional[float]) -> float:
    """Compute GPA change between semesters."""
    if previous_gpa is None:
        return 0.0
    return current_gpa - previous_gpa


def compute_engagement_drop(engagement_ratings: list[int], window: int = 3) -> bool:
    """Detect sudden engagement drop over rolling window."""
    if len(engagement_ratings) < 2:
        return False
    recent = engagement_ratings[-window:] if len(engagement_ratings) >= window else engagement_ratings
    if len(recent) < 2:
        return False
    avg_old = sum(recent[:-1]) / len(recent[:-1])
    return recent[-1] < avg_old - 1.0


def build_academic_features(
    attendance_pct: float,
    attendance_history: list[float],
    current_gpa: float,
    previous_gpa: Optional[float],
    failed_subjects: int,
    assignment_rate: float,
    participation_rating: Optional[int],
) -> dict:
    """Build feature vector for academic risk model."""
    return {
        "attendance_percentage": attendance_pct,
        "attendance_delta": compute_attendance_delta(attendance_history),
        "gpa_delta": compute_gpa_delta(current_gpa, previous_gpa),
        "failed_subjects_count": failed_subjects,
        "assignment_submission_rate": assignment_rate,
        "participation_rating": participation_rating or 3,
    }


def build_emotional_features(
    stress: int,
    motivation: int,
    sleep_quality: int,
    academic_confidence: int,
    engagement_ratings: list[int],
) -> dict:
    """Build feature vector for emotional risk model."""
    return {
        "stress_level": stress,
        "motivation_level": 10 - motivation,  # Invert: higher = more risk
        "sleep_quality": 10 - sleep_quality,  # Invert: higher = more risk
        "academic_confidence": 10 - academic_confidence,  # Invert: higher = more risk
        "engagement_drop": 1.0 if compute_engagement_drop(engagement_ratings) else 0.0,
    }


def build_financial_features(
    has_financial_difficulty: bool,
    attendance_delta: float,
    gpa_delta: float,
    working_part_time: bool = False,
    work_hours: int = 0,
    tuition_difficulty: int = 1,
    scholarship_dependent: bool = False,
    financial_pressure_study_impact: int = 1,
) -> dict:
    """Build feature vector for financial risk model."""
    return {
        "financial_difficulty": 1.0 if has_financial_difficulty else 0.0,
        "attendance_drop_with_financial": abs(attendance_delta) if has_financial_difficulty and attendance_delta < 0 else 0.0,
        "gpa_drop_with_financial": abs(gpa_delta) if has_financial_difficulty and gpa_delta < 0 else 0.0,
        "working_part_time": working_part_time,
        "work_hours": work_hours,
        "tuition_difficulty": tuition_difficulty,
        "scholarship_dependent": scholarship_dependent,
        "financial_pressure_study_impact": financial_pressure_study_impact,
    }


def features_to_dataframe(features: dict) -> pd.DataFrame:
    """Convert feature dict to a single-row DataFrame for model prediction."""
    return pd.DataFrame([features])
