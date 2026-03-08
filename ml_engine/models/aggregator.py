"""Gradiora ML Engine – Risk Aggregator & Classifier."""

from ml_engine.models.academic_risk import AcademicRiskModel
from ml_engine.models.emotional_risk import EmotionalRiskModel
from ml_engine.models.financial_risk import FinancialRiskModel


# Weights for combining risk scores
ACADEMIC_WEIGHT = 0.50
EMOTIONAL_WEIGHT = 0.30
FINANCIAL_WEIGHT = 0.20


class RiskAggregator:
    """Aggregates three independent risk models into overall dropout risk."""

    def __init__(self, model_dir: str = "./ml_engine/trained_models"):
        self.academic_model = AcademicRiskModel(model_dir)
        self.emotional_model = EmotionalRiskModel(model_dir)
        self.financial_model = FinancialRiskModel(model_dir)

    def load_models(self):
        """Try to load pre-trained models from disk."""
        self.academic_model.load()
        self.emotional_model.load()
        self.financial_model.load()

    def predict(
        self,
        academic_features: dict,
        emotional_features: dict | None,
        financial_features: dict | None,
        thresholds: dict | None = None,
    ) -> dict:
        """
        Compute full risk prediction with classification and explanation.

        Returns dict with: academic_risk, emotional_risk, financial_risk,
        overall_risk, risk_level, risk_type
        """
        thresholds = thresholds or {"high": 0.7, "medium": 0.4}

        # Individual predictions
        academic_risk = self.academic_model.predict_proba(academic_features)

        emotional_risk = 0.0
        if emotional_features:
            emotional_risk = self.emotional_model.predict_proba(emotional_features)

        financial_risk = 0.0
        if financial_features:
            financial_risk = self.financial_model.predict_proba(financial_features)

        # Weighted aggregation
        total_weight = ACADEMIC_WEIGHT
        weighted_sum = academic_risk * ACADEMIC_WEIGHT

        if emotional_features:
            weighted_sum += emotional_risk * EMOTIONAL_WEIGHT
            total_weight += EMOTIONAL_WEIGHT

        if financial_features:
            weighted_sum += financial_risk * FINANCIAL_WEIGHT
            total_weight += FINANCIAL_WEIGHT

        overall_risk = round(weighted_sum / total_weight, 4) if total_weight > 0 else 0.0

        # Classification
        if overall_risk >= thresholds["high"]:
            risk_level = "high"
        elif overall_risk >= thresholds["medium"]:
            risk_level = "medium"
        else:
            risk_level = "low"

        # Determine primary risk type
        risk_scores = {"academic": academic_risk, "emotional": emotional_risk, "financial": financial_risk}
        max_risk_type = max(risk_scores, key=risk_scores.get)

        # Check for mixed risk (multiple categories elevated)
        elevated = [k for k, v in risk_scores.items() if v >= thresholds["medium"]]
        risk_type = "mixed" if len(elevated) > 1 else max_risk_type

        return {
            "academic_risk": academic_risk,
            "emotional_risk": emotional_risk,
            "financial_risk": financial_risk,
            "overall_risk": overall_risk,
            "risk_level": risk_level,
            "risk_type": risk_type,
        }

    def classify_level(self, probability: float, thresholds: dict | None = None) -> str:
        """Classify a probability into low/medium/high."""
        thresholds = thresholds or {"high": 0.7, "medium": 0.4}
        if probability >= thresholds["high"]:
            return "high"
        elif probability >= thresholds["medium"]:
            return "medium"
        return "low"
