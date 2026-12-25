"""
FastAPI service for the Food Delivery ETA & Dynamic Fee Estimator.

Run it with:
    pip install -r backend/requirements.txt
    uvicorn backend.app:app --reload --port 8000

The deployed web application uses Next.js API routes with a JSON export of
the same trained pipeline; this service is the Python reference
implementation serving the identical model artifact (model/model.pkl).
"""

from __future__ import annotations

from fastapi import FastAPI, HTTPException

from backend.database import clear_predictions, count_predictions, list_predictions, save_prediction
from backend.fee_calculator import calculate_fee
from backend.prediction import ModelUnavailableError, predict_delivery_time
from backend.validation import SLA_THRESHOLD_MIN, PredictionRequest

app = FastAPI(
    title="Food Delivery ETA & Dynamic Fee Estimator",
    description="ML-powered ETA prediction with rule-based indicative fees.",
    version="1.0.0",
)


@app.get("/health")
def health():
    return {"ok": True}


@app.post("/predict")
def predict(payload: PredictionRequest):
    try:
        eta = predict_delivery_time(payload.model_dump())
    except ModelUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001 - never leak tracebacks to clients
        raise HTTPException(
            status_code=500, detail="The prediction service could not complete this request."
        ) from exc

    fee = calculate_fee(payload.model_dump())
    sla_status = "SLA_RISK" if eta > SLA_THRESHOLD_MIN else "ON_TRACK"

    try:
        prediction_id = save_prediction(
            {
                **payload.model_dump(),
                "predicted_eta_min": round(eta, 1),
                "sla_threshold_min": SLA_THRESHOLD_MIN,
                "sla_status": sla_status,
                "estimated_fee_bdt": fee.total,
                "fee_breakdown": fee.to_dict()["breakdown"],
            }
        )
    except Exception as exc:  # noqa: BLE001 - history must not break predictions
        print(f"[database] failed to save prediction: {exc}")
        prediction_id = None

    return {
        "prediction_id": prediction_id,
        "predicted_eta_min": round(eta, 1),
        "sla_status": sla_status,
        "sla_threshold_min": SLA_THRESHOLD_MIN,
        "fee": fee.to_dict(),
        "input": payload.model_dump(),
    }


@app.get("/predictions")
def get_predictions(limit: int = 50, offset: int = 0, sla_status: str | None = None):
    try:
        items = list_predictions(limit=limit, offset=offset, sla_status=sla_status)
        return {"items": items, "total": count_predictions()}
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail="Could not load prediction history.") from exc


@app.delete("/predictions")
def delete_predictions():
    try:
        return {"deleted_count": clear_predictions()}
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail="Could not clear prediction history.") from exc
