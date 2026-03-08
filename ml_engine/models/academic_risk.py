"""Gradiora ML Engine – Academic Risk Model."""

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier
import joblib
import os

FEATURE_NAMES = [
    "attendance_percentage",
    "attendance_delta",
    "gpa_delta",
    "failed_subjects_count",
    "assignment_submission_rate",
    "participation_rating",
]


class AcademicRiskModel:
    """Academic risk model using Logistic Regression (baseline) + XGBoost."""

    def __init__(self, model_dir: str = "./ml_engine/trained_models"):
        self.model_dir = model_dir
        self.scaler = StandardScaler()
        self.lr_model = LogisticRegression(random_state=42, max_iter=1000)
        self.xgb_model = XGBClassifier(
            n_estimators=100,
            max_depth=4,
            learning_rate=0.1,
            random_state=42,
            use_label_encoder=False,
            eval_metric="logloss",
        )
        self.is_trained = False

    def train(self, X: pd.DataFrame, y: np.ndarray):
        """Train both LR and XGBoost models."""
        X_scaled = self.scaler.fit_transform(X[FEATURE_NAMES])
        self.lr_model.fit(X_scaled, y)
        self.xgb_model.fit(X[FEATURE_NAMES], y)
        self.is_trained = True

    def predict_proba(self, features: dict) -> float:
        """Predict academic risk probability (0-1). Uses XGBoost if trained, else rule-based."""
        if not self.is_trained:
            return self._rule_based_prediction(features)

        df = pd.DataFrame([features])[FEATURE_NAMES]
        prob = float(self.xgb_model.predict_proba(df)[0][1])
        return round(prob, 4)

    def _rule_based_prediction(self, features: dict) -> float:
        """Fallback rule-based prediction when models haven't been trained."""
        risk = 0.0

        # Attendance factor
        att = features.get("attendance_percentage", 100)
        if att < 60:
            risk += 0.3
        elif att < 75:
            risk += 0.2
        elif att < 85:
            risk += 0.1

        # Attendance decline
        att_delta = features.get("attendance_delta", 0)
        if att_delta < -15:
            risk += 0.15
        elif att_delta < -10:
            risk += 0.1

        # GPA decline
        gpa_delta = features.get("gpa_delta", 0)
        if gpa_delta < -1.5:
            risk += 0.2
        elif gpa_delta < -1.0:
            risk += 0.15
        elif gpa_delta < -0.5:
            risk += 0.1

        # Failed subjects
        failed = features.get("failed_subjects_count", 0)
        risk += min(failed * 0.1, 0.3)

        # Assignment rate
        assign_rate = features.get("assignment_submission_rate", 100)
        if assign_rate < 50:
            risk += 0.15
        elif assign_rate < 70:
            risk += 0.1

        # Participation
        participation = features.get("participation_rating", 3)
        if participation <= 2:
            risk += 0.1

        return min(round(risk, 4), 1.0)

    def save(self):
        """Save trained models to disk."""
        os.makedirs(self.model_dir, exist_ok=True)
        if self.is_trained:
            joblib.dump(self.lr_model, os.path.join(self.model_dir, "academic_lr.joblib"))
            joblib.dump(self.xgb_model, os.path.join(self.model_dir, "academic_xgb.joblib"))
            joblib.dump(self.scaler, os.path.join(self.model_dir, "academic_scaler.joblib"))

    def load(self):
        """Load trained models from disk."""
        try:
            self.lr_model = joblib.load(os.path.join(self.model_dir, "academic_lr.joblib"))
            self.xgb_model = joblib.load(os.path.join(self.model_dir, "academic_xgb.joblib"))
            self.scaler = joblib.load(os.path.join(self.model_dir, "academic_scaler.joblib"))
            self.is_trained = True
        except FileNotFoundError:
            self.is_trained = False
