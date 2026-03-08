"""Gradiora ML Engine – Financial Risk Model."""

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
import joblib
import os

FEATURE_NAMES = [
    "financial_difficulty",
    "attendance_drop_with_financial",
    "gpa_drop_with_financial",
]


class FinancialRiskModel:
    """Financial risk model using Logistic Regression (interpretable baseline)."""

    def __init__(self, model_dir: str = "./ml_engine/trained_models"):
        self.model_dir = model_dir
        self.model = LogisticRegression(random_state=42, max_iter=500)
        self.is_trained = False

    def train(self, X: pd.DataFrame, y: np.ndarray):
        """Train the financial risk model."""
        self.model.fit(X[FEATURE_NAMES], y)
        self.is_trained = True

    def predict_proba(self, features: dict) -> float:
        """Predict financial risk probability (0-1)."""
        if not self.is_trained:
            return self._rule_based_prediction(features)

        df = pd.DataFrame([features])[FEATURE_NAMES]
        prob = float(self.model.predict_proba(df)[0][1])
        return round(prob, 4)

    def _rule_based_prediction(self, features: dict) -> float:
        """Rule-based fallback for financial risk assessment."""
        if not features.get("financial_difficulty", False):
            return 0.0

        risk = 0.3  # Base risk if financial difficulty reported

        att_drop = features.get("attendance_drop_with_financial", 0)
        if att_drop > 15:
            risk += 0.25
        elif att_drop > 10:
            risk += 0.15
        elif att_drop > 5:
            risk += 0.1

        gpa_drop = features.get("gpa_drop_with_financial", 0)
        if gpa_drop > 1.5:
            risk += 0.25
        elif gpa_drop > 1.0:
            risk += 0.15
        elif gpa_drop > 0.5:
            risk += 0.1

        return min(round(risk, 4), 1.0)

    def save(self):
        os.makedirs(self.model_dir, exist_ok=True)
        if self.is_trained:
            joblib.dump(self.model, os.path.join(self.model_dir, "financial_lr.joblib"))

    def load(self):
        try:
            self.model = joblib.load(os.path.join(self.model_dir, "financial_lr.joblib"))
            self.is_trained = True
        except FileNotFoundError:
            self.is_trained = False
