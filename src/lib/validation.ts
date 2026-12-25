/**
 * Shared request validation for prediction inputs.
 * Used by the API route; the form mirrors the same rules client-side.
 */

import {
  TIME_OF_DAY,
  TRAFFIC_LEVELS,
  VEHICLE_TYPES,
  WEATHER_CONDITIONS,
  isOneOf,
} from "@/lib/config";

export interface PredictionInput {
  distanceKm: number;
  weather: string;
  trafficLevel: string;
  timeOfDay: string;
  vehicleType: string;
  preparationTimeMin: number;
  courierExperienceYrs: number;
}

export type ValidationResult =
  | { ok: true; input: PredictionInput }
  | { ok: false; errors: Record<string, string> };

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function validatePredictionInput(body: unknown): ValidationResult {
  const errors: Record<string, string> = {};
  if (!body || typeof body !== "object") {
    return { ok: false, errors: { body: "Request body must be a JSON object." } };
  }
  const b = body as Record<string, unknown>;

  if (!isFiniteNumber(b.distanceKm)) {
    errors.distanceKm = "Distance is required and must be a number.";
  } else if (b.distanceKm <= 0) {
    errors.distanceKm = "Distance must be greater than zero.";
  } else if (b.distanceKm > 200) {
    errors.distanceKm = "Distance must not exceed 200 km.";
  }

  if (!isOneOf(WEATHER_CONDITIONS, b.weather)) {
    errors.weather = "Please select a valid weather condition.";
  }
  if (!isOneOf(TRAFFIC_LEVELS, b.trafficLevel)) {
    errors.trafficLevel = "Please select a valid traffic level.";
  }
  if (!isOneOf(TIME_OF_DAY, b.timeOfDay)) {
    errors.timeOfDay = "Please select a valid time of day.";
  }
  if (!isOneOf(VEHICLE_TYPES, b.vehicleType)) {
    errors.vehicleType = "Please select a valid vehicle type.";
  }

  if (!isFiniteNumber(b.preparationTimeMin)) {
    errors.preparationTimeMin = "Preparation time is required and must be a number.";
  } else if (!Number.isInteger(b.preparationTimeMin)) {
    errors.preparationTimeMin = "Preparation time must be a whole number of minutes.";
  } else if (b.preparationTimeMin < 0 || b.preparationTimeMin > 240) {
    errors.preparationTimeMin = "Preparation time must be between 0 and 240 minutes.";
  }

  if (!isFiniteNumber(b.courierExperienceYrs)) {
    errors.courierExperienceYrs = "Courier experience is required and must be a number.";
  } else if (b.courierExperienceYrs < 0 || b.courierExperienceYrs > 50) {
    errors.courierExperienceYrs = "Courier experience must be between 0 and 50 years.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    input: {
      distanceKm: b.distanceKm as number,
      weather: b.weather as string,
      trafficLevel: b.trafficLevel as string,
      timeOfDay: b.timeOfDay as string,
      vehicleType: b.vehicleType as string,
      preparationTimeMin: b.preparationTimeMin as number,
      courierExperienceYrs: b.courierExperienceYrs as number,
    },
  };
}
