"""Gradiora ML Engine – Emotional Risk Model."""

import numpy as np
import pandas as pd
from xgboost import XGBClassifier
import joblib
import os

FEATURE_NAMES = [
    "stress_level",
    "motivation_level",
    "sleep_quality",
    "academic_confidence",
    "engagement_drop",
]


class EmotionalRiskModel:
    """Emotional risk model using XGBoost with rule-based fallback."""

    def __init__(self, model_dir: str = "./ml_engine/trained_models"):
        self.model_dir = model_dir
        self.model = XGBClassifier(
            n_estimators=80,
            max_depth=3,
            learning_rate=0.1,
            random_state=42,
            use_label_encoder=False,
            eval_metric="logloss",
        )
        self.is_trained = False

    def train(self, X: pd.DataFrame, y: np.ndarray):
        """Train the emotional risk model."""
        self.model.fit(X[FEATURE_NAMES], y)
        self.is_trained = True

    def predict_proba(self, features: dict) -> float:
        """Predict emotional risk probability (0-1)."""
        if not self.is_trained:
            return self._rule_based_prediction(features)

        df = pd.DataFrame([features])[FEATURE_NAMES]
        prob = float(self.model.predict_proba(df)[0][1])
        return round(prob, 4)

    def _rule_based_prediction(self, features: dict) -> float:
        """Rule-based fallback using normalized values for emotional risk assessment."""
        # Variables are 1-10; normalize to 0-1
        stress_norm = features.get("stress_level", 5) / 10.0
        
        # Motivation, Sleep, Confidence are already inverted in features (10 - X)
        # Higher inverted value = lower actual value = more risk
        motivation_norm = features.get("motivation_level", 5) / 10.0
        sleep_norm = features.get("sleep_quality", 5) / 10.0
        confidence_norm = features.get("academic_confidence", 5) / 10.0
        
        # Combine normalized factors:
        # Higher stress -> higher risk
        # Lower motivation (higher inverted) -> higher risk
        # Lower confidence (higher inverted) -> higher risk
        # Lower sleep (higher inverted) -> higher risk
        risk = (stress_norm + motivation_norm + sleep_norm + confidence_norm) / 4.0

        if features.get("engagement_drop", 0) > 0:
            risk += 0.15

        return min(round(risk, 4), 1.0)

    def save(self):
        os.makedirs(self.model_dir, exist_ok=True)
        if self.is_trained:
            joblib.dump(self.model, os.path.join(self.model_dir, "emotional_xgb.joblib"))

    def load(self):
        try:
            self.model = joblib.load(os.path.join(self.model_dir, "emotional_xgb.joblib"))
            self.is_trained = True
        except FileNotFoundError:
            self.is_trained = False
