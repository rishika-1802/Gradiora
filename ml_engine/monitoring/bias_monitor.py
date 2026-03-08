"""Gradiora ML Engine – Bias Monitoring Module."""

from typing import Optional


def compute_department_bias(department_predictions: dict[str, list[float]]) -> dict:
    """
    Compare prediction rates across departments to detect bias.

    Args:
        department_predictions: dict of {department_name: [risk_probability_list]}

    Returns:
        Bias report with rates and deviation analysis.
    """
    if not department_predictions:
        return {"bias_detected": False, "departments": []}

    overall_rates = []
    department_stats = []

    for dept, predictions in department_predictions.items():
        if not predictions:
            continue

        avg_risk = sum(predictions) / len(predictions)
        high_risk_count = sum(1 for p in predictions if p >= 0.7)
        high_risk_rate = high_risk_count / len(predictions) * 100

        department_stats.append({
            "department": dept,
            "total_students": len(predictions),
            "average_risk": round(avg_risk, 4),
            "high_risk_rate": round(high_risk_rate, 1),
            "high_risk_count": high_risk_count,
        })
        overall_rates.append(high_risk_rate)

    if not overall_rates:
        return {"bias_detected": False, "departments": []}

    global_avg = sum(overall_rates) / len(overall_rates)
    max_deviation = max(abs(r - global_avg) for r in overall_rates) if overall_rates else 0

    # Flag if any department's high-risk rate deviates more than 15% from average
    bias_detected = max_deviation > 15.0

    return {
        "bias_detected": bias_detected,
        "global_average_high_risk_rate": round(global_avg, 1),
        "max_deviation": round(max_deviation, 1),
        "departments": department_stats,
        "recommendation": (
            "Significant disparity detected across departments. "
            "Review feature distributions and model calibration."
            if bias_detected
            else "No significant bias detected across departments."
        ),
    }


def compute_false_positive_analysis(
    predictions: list[float],
    actual_outcomes: list[int],
    threshold: float = 0.7,
) -> dict:
    """
    Compute false positive rate for the risk predictions.

    Args:
        predictions: Risk probabilities
        actual_outcomes: 1 = actually at risk/dropped, 0 = not
        threshold: Classification threshold
    """
    if not predictions or not actual_outcomes:
        return {"error": "Insufficient data"}

    tp = fp = tn = fn = 0
    for pred, actual in zip(predictions, actual_outcomes):
        predicted_positive = pred >= threshold
        if predicted_positive and actual == 1:
            tp += 1
        elif predicted_positive and actual == 0:
            fp += 1
        elif not predicted_positive and actual == 1:
            fn += 1
        else:
            tn += 1

    total = tp + fp + tn + fn
    fpr = fp / (fp + tn) if (fp + tn) > 0 else 0.0
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0

    return {
        "total_predictions": total,
        "true_positives": tp,
        "false_positives": fp,
        "true_negatives": tn,
        "false_negatives": fn,
        "false_positive_rate": round(fpr, 4),
        "precision": round(precision, 4),
        "recall": round(recall, 4),
    }
