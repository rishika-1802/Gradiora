"""Gradiora ML Engine – Risk Computation Service (used by backend)."""

from ml_engine.models.aggregator import RiskAggregator
from ml_engine.features.engineering import (
    build_academic_features,
    build_emotional_features,
    build_financial_features,
    compute_attendance_delta,
)
from ml_engine.explainability.shap_explainer import generate_explanation
from typing import Optional


class RiskComputeService:
    """
    High-level service that the backend calls to compute risk for a student.
    Orchestrates feature engineering, model prediction, and explanation generation.
    """

    def __init__(self, model_dir: str = "./ml_engine/trained_models"):
        self.aggregator = RiskAggregator(model_dir)
        self.aggregator.load_models()

    def compute_student_risk(
        self,
        # Academic data
        attendance_pct: float,
        attendance_history: list[float],
        current_gpa: float,
        previous_gpa: Optional[float],
        failed_subjects: int,
        assignment_rate: float,
        participation_rating: Optional[int],
        # Emotional data (optional, consent-gated)
        stress_level: Optional[int] = None,
        motivation_level: Optional[int] = None,
        sleep_quality: Optional[int] = None,
        academic_confidence: Optional[int] = None,
        engagement_ratings: Optional[list[int]] = None,
        # Financial data (optional, consent-gated)
        has_financial_difficulty: Optional[bool] = None,
        working_part_time: Optional[bool] = False,
        work_hours: Optional[int] = 0,
        tuition_difficulty: Optional[int] = 1,
        scholarship_dependent: Optional[bool] = False,
        financial_pressure_study_impact: Optional[int] = 1,
        # Thresholds
        thresholds: Optional[dict] = None,
    ) -> dict:
        """
        Compute full risk assessment for a student.

        Returns a dict containing:
        - academic_risk, emotional_risk, financial_risk, overall_risk
        - risk_level, risk_type
        - explanation (shap-style top factors)
        - explanation_text (plain language)
        """
        # Build academic features
        academic_features = build_academic_features(
            attendance_pct=attendance_pct,
            attendance_history=attendance_history,
            current_gpa=current_gpa,
            previous_gpa=previous_gpa,
            failed_subjects=failed_subjects,
            assignment_rate=assignment_rate,
            participation_rating=participation_rating,
        )

        # Build emotional features (if consent given)
        emotional_features = None
        if stress_level is not None:
            emotional_features = build_emotional_features(
                stress=stress_level,
                motivation=motivation_level or 5,
                sleep_quality=sleep_quality or 5,
                academic_confidence=academic_confidence or 5,
                engagement_ratings=engagement_ratings or [],
            )

        # Build financial features (if consent given)
        financial_features = None
        if has_financial_difficulty is not None:
            att_delta = compute_attendance_delta(attendance_history)
            financial_features = build_financial_features(
                has_financial_difficulty=has_financial_difficulty,
                attendance_delta=att_delta,
                gpa_delta=current_gpa - (previous_gpa or current_gpa),
                working_part_time=working_part_time,
                work_hours=work_hours,
                tuition_difficulty=tuition_difficulty,
                scholarship_dependent=scholarship_dependent,
                financial_pressure_study_impact=financial_pressure_study_impact,
            )

        # Run aggregated prediction
        risk_result = self.aggregator.predict(
            academic_features=academic_features,
            emotional_features=emotional_features,
            financial_features=financial_features,
            thresholds=thresholds,
        )

        # Generate explanation
        explanation = generate_explanation(
            features=academic_features,
            risk_result=risk_result,
            academic_features=academic_features,
            emotional_features=emotional_features,
            financial_features=financial_features,
        )

        return {
            **risk_result,
            "explanation": explanation,
            "explanation_text": explanation["explanation_text"],
        }


def check_early_warnings(
    attendance_pct: float,
    failed_subjects: int,
    gpa_delta: float,
    stress_level: Optional[int],
    attendance_history: list[float],
    thresholds: Optional[dict] = None,
) -> list[dict]:
    """
    Check early warning triggers and return list of triggered alerts.
    """
    thresholds = thresholds or {
        "attendance": 75.0,
        "failed_subjects": 2,
        "gpa_drop": 1.0,
        "stress": 7,
    }

    warnings = []

    if attendance_pct < thresholds["attendance"]:
        warnings.append({
            "type": "attendance",
            "severity": "high" if attendance_pct < 60 else "medium",
            "message": f"Attendance at {attendance_pct:.1f}%, below {thresholds['attendance']}% threshold",
        })

    if failed_subjects >= thresholds["failed_subjects"]:
        warnings.append({
            "type": "academic",
            "severity": "high",
            "message": f"{failed_subjects} subjects failed (threshold: {thresholds['failed_subjects']})",
        })

    if gpa_delta < -thresholds["gpa_drop"]:
        warnings.append({
            "type": "academic",
            "severity": "high" if gpa_delta < -1.5 else "medium",
            "message": f"GPA dropped by {abs(gpa_delta):.2f} (threshold: {thresholds['gpa_drop']})",
        })

    if stress_level and stress_level >= thresholds["stress"]:
        warnings.append({
            "type": "emotional",
            "severity": "high" if stress_level >= 9 else "medium",
            "message": f"Stress level at {stress_level}/10 (threshold: {thresholds['stress']})",
        })

    # Check for sudden attendance decline
    if len(attendance_history) >= 3:
        recent_avg = sum(attendance_history[-3:]) / 3
        if len(attendance_history) >= 6:
            older_avg = sum(attendance_history[-6:-3]) / 3
            if older_avg - recent_avg > 15:
                warnings.append({
                    "type": "attendance",
                    "severity": "high",
                    "message": f"Sudden attendance decline: {older_avg:.1f}% to {recent_avg:.1f}%",
                })

    return warnings
