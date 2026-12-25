"""Request validation — Pydantic schemas with the exact allowed domains."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

Weather = Literal["Clear", "Foggy", "Rainy", "Snowy", "Windy"]
TrafficLevel = Literal["Low", "Medium", "High"]
TimeOfDay = Literal["Morning", "Afternoon", "Evening", "Night"]
VehicleType = Literal["Bike", "Car", "Scooter"]


class PredictionRequest(BaseModel):
    distance_km: float = Field(..., gt=0, le=200, description="Delivery distance in km")
    weather: Weather
    traffic_level: TrafficLevel
    time_of_day: TimeOfDay
    vehicle_type: VehicleType
    preparation_time_min: int = Field(..., ge=0, le=240)
    courier_experience_yrs: float = Field(..., ge=0, le=50)


SLA_THRESHOLD_MIN = 60.0  # demo threshold, configurable by the business
