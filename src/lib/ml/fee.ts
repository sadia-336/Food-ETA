/**
 * Indicative, rule-based dynamic delivery fee calculator.
 *
 * IMPORTANT: the training dataset contains no delivery-fee target column, so
 * fees are intentionally NOT predicted by the ML model. This transparent
 * rule-based calculator is the only fee logic in the application, and every
 * parameter lives in `@/lib/config` (FEE_CONFIG).
 *
 *   Estimated Fee = Base Fee + Traffic Surcharge + Weather Surcharge
 *                 + Distance Surcharge
 */

import { FEE_CONFIG } from "@/lib/config";
import type { PredictionInput } from "@/lib/validation";

export interface FeeBreakdownLine {
  key: "base" | "traffic" | "weather" | "distance";
  label: string;
  amount: number;
  applied: boolean;
  detail: string;
}

export interface FeeEstimate {
  baseFee: number;
  trafficSurcharge: number;
  weatherSurcharge: number;
  distanceSurcharge: number;
  total: number;
  breakdown: FeeBreakdownLine[];
}

export function calculateFee(input: PredictionInput): FeeEstimate {
  const cfg = FEE_CONFIG;

  const trafficApplies = input.trafficLevel === "High";
  const weatherApplies = (cfg.adverseWeather as readonly string[]).includes(input.weather);
  const distanceApplies = input.distanceKm > cfg.distanceThresholdKm;

  const breakdown: FeeBreakdownLine[] = [
    {
      key: "base",
      label: "Base fee",
      amount: cfg.baseFee,
      applied: true,
      detail: "Standard delivery charge",
    },
    {
      key: "traffic",
      label: "High traffic surcharge",
      amount: trafficApplies ? cfg.highTrafficSurcharge : 0,
      applied: trafficApplies,
      detail: trafficApplies ? "Traffic level is High" : "Traffic level is not High",
    },
    {
      key: "weather",
      label: "Adverse weather surcharge",
      amount: weatherApplies ? cfg.adverseWeatherSurcharge : 0,
      applied: weatherApplies,
      detail: weatherApplies
        ? `${input.weather} conditions`
        : `${input.weather} — no surcharge`,
    },
    {
      key: "distance",
      label: "Long distance surcharge",
      amount: distanceApplies ? cfg.distanceSurcharge : 0,
      applied: distanceApplies,
      detail: distanceApplies
        ? `${input.distanceKm} km exceeds ${cfg.distanceThresholdKm} km`
        : `Within ${cfg.distanceThresholdKm} km`,
    },
  ];

  const total =
    cfg.baseFee +
    (trafficApplies ? cfg.highTrafficSurcharge : 0) +
    (weatherApplies ? cfg.adverseWeatherSurcharge : 0) +
    (distanceApplies ? cfg.distanceSurcharge : 0);

  return {
    baseFee: cfg.baseFee,
    trafficSurcharge: trafficApplies ? cfg.highTrafficSurcharge : 0,
    weatherSurcharge: weatherApplies ? cfg.adverseWeatherSurcharge : 0,
    distanceSurcharge: distanceApplies ? cfg.distanceSurcharge : 0,
    total,
    breakdown,
  };
}
