"""
Model loading and prediction for the FastAPI service.

The complete scikit-learn Pipeline (preprocessing + estimator) is loaded
once from ``model/model.pkl`` with joblib and reused for every request.
If the artifact is missing, a clear, user-safe error is raised instead of
a raw traceback.
"""

from __future__ import annotations

import os
from typing import Any

import pandas as pd

MODEL_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "model", "model.pkl"
)

_model = None
_model_error: str | None = None


class ModelUnavailableError(RuntimeError):
    """Raised when model.pkl cannot be loaded."""


def load_model():
    global _model, _model_error
    if _model is not None:
        return _model
    if _model_error is not None:
        raise ModelUnavailableError(_model_error)
    try:
        import joblib  # imported lazily so the module loads without the stack
    except ImportError as exc:  # pragma: no cover - environment guard
        _model_error = "The 'joblib' package is not installed. Run: pip install -r backend/requirements.txt"
        raise ModelUnavailableError(_model_error) from exc
    if not os.path.exists(MODEL_PATH):
        _model_error = (
            f"Model artifact not found at {MODEL_PATH}. "
            "Run `python3 scripts/train_model.py` to generate model/model.pkl."
        )
        raise ModelUnavailableError(_model_error)
    try:
        _model = joblib.load(MODEL_PATH)
    except Exception as exc:  # noqa: BLE001 - surface a friendly message
        _model_error = f"Failed to load model/model.pkl ({type(exc).__name__})."
        raise ModelUnavailableError(_model_error) from exc
    return _model


def predict_delivery_time(data: dict[str, Any]) -> float:
    """Run the trained pipeline for one order. Feature names are exact."""
    model = load_model()
    input_df = pd.DataFrame(
        [
            {
                "Distance_km": data["distance_km"],
                "Weather": data["weather"],
                "Traffic_Level": data["traffic_level"],
                "Time_of_Day": data["time_of_day"],
                "Vehicle_Type": data["vehicle_type"],
                "Preparation_Time_min": data["preparation_time_min"],
                "Courier_Experience_yrs": data["courier_experience_yrs"],
            }
        ]
    )
    prediction = float(model.predict(input_df)[0])
    if prediction != prediction or prediction in (float("inf"), float("-inf")):
        raise ValueError("Model produced a non-finite prediction.")
    # Guard against nonsensical outputs while preserving model behaviour.
    return max(1.0, min(240.0, prediction))
