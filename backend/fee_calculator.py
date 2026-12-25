"""
Indicative, rule-based dynamic delivery fee calculator.

The dataset contains no delivery-fee target column, so fees are NOT
ML-generated. The rules below are the single source of truth for the
Python service (the Next.js app mirrors them in src/lib/config.ts):

    Estimated Fee = Base Fee + Traffic Surcharge + Weather Surcharge
                  + Distance Surcharge
"""

from __future__ import annotations

from dataclasses import dataclass, field

# --- Business configuration (change values here only) -----------------------
BASE_FEE_BDT = 50.0
HIGH_TRAFFIC_SURCHARGE_BDT = 20.0
ADVERSE_WEATHER_SURCHARGE_BDT = 15.0
ADVERSE_WEATHER = {"Rainy", "Snowy", "Foggy"}
DISTANCE_THRESHOLD_KM = 8.0
DISTANCE_SURCHARGE_BDT = 10.0
# ----------------------------------------------------------------------------


@dataclass
class FeeBreakdownLine:
    key: str
    label: str
    amount: float
    applied: bool
    detail: str


@dataclass
class FeeEstimate:
    base_fee: float
    traffic_surcharge: float
    weather_surcharge: float
    distance_surcharge: float
    total: float
    breakdown: list[FeeBreakdownLine] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "baseFee": self.base_fee,
            "trafficSurcharge": self.traffic_surcharge,
            "weatherSurcharge": self.weather_surcharge,
            "distanceSurcharge": self.distance_surcharge,
            "total": self.total,
            "breakdown": [
                {
                    "key": line.key,
                    "label": line.label,
                    "amount": line.amount,
                    "applied": line.applied,
                    "detail": line.detail,
                }
                for line in self.breakdown
            ],
        }


def calculate_fee(data: dict) -> FeeEstimate:
    traffic_applies = data["traffic_level"] == "High"
    weather_applies = data["weather"] in ADVERSE_WEATHER
    distance_applies = float(data["distance_km"]) > DISTANCE_THRESHOLD_KM

    breakdown = [
        FeeBreakdownLine("base", "Base fee", BASE_FEE_BDT, True, "Standard delivery charge"),
        FeeBreakdownLine(
            "traffic",
            "High traffic surcharge",
            HIGH_TRAFFIC_SURCHARGE_BDT if traffic_applies else 0.0,
            traffic_applies,
            "Traffic level is High" if traffic_applies else "Traffic level is not High",
        ),
        FeeBreakdownLine(
            "weather",
            "Adverse weather surcharge",
            ADVERSE_WEATHER_SURCHARGE_BDT if weather_applies else 0.0,
            weather_applies,
            f"{data['weather']} conditions" if weather_applies else f"{data['weather']} — no surcharge",
        ),
        FeeBreakdownLine(
            "distance",
            "Long distance surcharge",
            DISTANCE_SURCHARGE_BDT if distance_applies else 0.0,
            distance_applies,
            f"{data['distance_km']} km exceeds {DISTANCE_THRESHOLD_KM} km"
            if distance_applies
            else f"Within {DISTANCE_THRESHOLD_KM} km",
        ),
    ]

    return FeeEstimate(
        base_fee=BASE_FEE_BDT,
        traffic_surcharge=HIGH_TRAFFIC_SURCHARGE_BDT if traffic_applies else 0.0,
        weather_surcharge=ADVERSE_WEATHER_SURCHARGE_BDT if weather_applies else 0.0,
        distance_surcharge=DISTANCE_SURCHARGE_BDT if distance_applies else 0.0,
        total=BASE_FEE_BDT
        + (HIGH_TRAFFIC_SURCHARGE_BDT if traffic_applies else 0.0)
        + (ADVERSE_WEATHER_SURCHARGE_BDT if weather_applies else 0.0)
        + (DISTANCE_SURCHARGE_BDT if distance_applies else 0.0),
        breakdown=breakdown,
    )
