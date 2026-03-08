"""Gradiora ML Engine – SHAP Explainability Module."""

import numpy as np
import pandas as pd
from typing import Optional


def generate_explanation(
    features: dict,
    risk_result: dict,
    academic_features: dict,
    emotional_features: Optional[dict],
    financial_features: Optional[dict],
) -> dict:
    """
    Generate human-readable explanation for a student's risk prediction.
    Uses feature-level analysis to produce plain-language explanations.

    In production with trained models, this would use SHAP TreeExplainer.
    This implementation provides rule-based explanations that mirror
    what SHAP would highlight.
    """
    top_factors = []
    feature_impacts = {}

    # Academic factors
    att = academic_features.get("attendance_percentage", 100)
    att_delta = academic_features.get("attendance_delta", 0)
    gpa_delta = academic_features.get("gpa_delta", 0)
    failed = academic_features.get("failed_subjects_count", 0)
    assign_rate = academic_features.get("assignment_submission_rate", 100)
    participation = academic_features.get("participation_rating", 3)

    if att < 75:
        impact = round((75 - att) / 100, 3)
        top_factors.append({
            "factor": "Low Attendance",
            "description": f"Current attendance is {att:.1f}%, below the 75% threshold",
            "impact": impact,
            "category": "academic",
        })
        feature_impacts["attendance_percentage"] = -impact

    if att_delta < -10:
        impact = round(abs(att_delta) / 100, 3)
        top_factors.append({
            "factor": "Attendance Decline",
            "description": f"Attendance dropped by {abs(att_delta):.1f}% over recent months",
            "impact": impact,
            "category": "academic",
        })
        feature_impacts["attendance_delta"] = -impact

    if gpa_delta < -0.5:
        impact = round(abs(gpa_delta) / 10, 3)
        top_factors.append({
            "factor": "GPA Decline",
            "description": f"GPA decreased by {abs(gpa_delta):.2f} points from previous semester",
            "impact": impact,
            "category": "academic",
        })
        feature_impacts["gpa_delta"] = -impact

    if failed >= 2:
        impact = round(failed * 0.05, 3)
        top_factors.append({
            "factor": "Multiple Failed Subjects",
            "description": f"{failed} subjects failed this semester",
            "impact": impact,
            "category": "academic",
        })
        feature_impacts["failed_subjects_count"] = impact

    if assign_rate < 70:
        impact = round((70 - assign_rate) / 200, 3)
        top_factors.append({
            "factor": "Low Assignment Submission",
            "description": f"Assignment submission rate is {assign_rate:.1f}%",
            "impact": impact,
            "category": "academic",
        })
        feature_impacts["assignment_submission_rate"] = -impact

    if participation <= 2:
        top_factors.append({
            "factor": "Low Participation",
            "description": f"Participation rating is {participation}/5",
            "impact": 0.05,
            "category": "academic",
        })
        feature_impacts["participation_rating"] = -0.05

    # Emotional factors
    if emotional_features:
        stress = emotional_features.get("stress_level", 5)
        if stress >= 7:
            impact = round(stress / 40, 3)
            top_factors.append({
                "factor": "High Stress Level",
                "description": f"Reported stress level: {stress}/10",
                "impact": impact,
                "category": "emotional",
            })
            feature_impacts["stress_level"] = impact

        motivation_inv = emotional_features.get("motivation_level", 5)
        if motivation_inv >= 6:
            actual_motivation = 10 - motivation_inv
            top_factors.append({
                "factor": "Low Motivation",
                "description": f"Motivation level: {actual_motivation}/10",
                "impact": round(motivation_inv / 50, 3),
                "category": "emotional",
            })

        sleep_inv = emotional_features.get("sleep_quality", 5)
        if sleep_inv >= 6:
            actual_sleep = 10 - sleep_inv
            top_factors.append({
                "factor": "Poor Sleep Quality",
                "description": f"Sleep quality: {actual_sleep}/10",
                "impact": round(sleep_inv / 50, 3),
                "category": "emotional",
            })

    # Financial factors
    if financial_features and financial_features.get("financial_difficulty", 0):
        top_factors.append({
            "factor": "Financial Difficulty",
            "description": "Student reported financial difficulty affecting academics",
            "impact": 0.15,
            "category": "financial",
        })

    # Sort by impact descending
    top_factors.sort(key=lambda x: x["impact"], reverse=True)

    # Generate plain-language summary
    summary_parts = [f["description"] for f in top_factors[:3]]
    explanation_text = "; ".join(summary_parts) if summary_parts else "No significant risk factors identified"

    return {
        "top_factors": top_factors[:5],
        "shap_values": feature_impacts,
        "explanation_text": explanation_text,
    }


def try_shap_explanation(model, features_df: pd.DataFrame) -> Optional[dict]:
    """
    Attempt SHAP TreeExplainer on a trained model.
    Returns SHAP values dict or None if not available.
    """
    try:
        import shap
        explainer = shap.TreeExplainer(model)
        shap_values = explainer.shap_values(features_df)

        if isinstance(shap_values, list):
            shap_values = shap_values[1]  # For binary classification, use class 1

        feature_names = features_df.columns.tolist()
        shap_dict = {
            name: round(float(val), 4)
            for name, val in zip(feature_names, shap_values[0])
        }

        return shap_dict
    except Exception:
        return None
