/**
 * Central application configuration.
 *
 * Every tunable value that a business owner or instructor might want to
 * change lives here — the SLA threshold, the fee rule parameters, and the
 * allowed categorical domains. No other file hardcodes these values.
 */

export const APP = {
  name: "FoodTrack",
  fullName: "Food Delivery ETA & Dynamic Fee Estimator",
  tagline: "Machine-learning powered delivery time estimation with transparent, rule-based dynamic fees.",
  currency: "BDT",
  currencySymbol: "৳",
} as const;

/**
 * SLA (service level agreement) configuration.
 * Predictions above the threshold are flagged as SLA risk.
 */
export const SLA_CONFIG = {
  thresholdMin: 60,
  note: "Demo threshold — configurable by the business. Predictions above this limit are flagged as delivery delay risk.",
} as const;

/**
 * Indicative rule-based delivery fee configuration.
 * The dataset has no fee target column, so fees are deliberately NOT
 * ML-generated. This transparent rule set is the single source of truth.
 *
 * Estimated Fee = Base Fee + Traffic Surcharge + Weather Surcharge
 *               + Distance Surcharge
 */
export const FEE_CONFIG = {
  baseFee: 50,
  highTrafficSurcharge: 20,
  adverseWeatherSurcharge: 15,
  /** Weather conditions that trigger the adverse-weather surcharge. */
  adverseWeather: ["Rainy", "Snowy", "Foggy"] as readonly string[],
  /** Distance (km) strictly above this value triggers the distance surcharge. */
  distanceThresholdKm: 8,
  distanceSurcharge: 10,
} as const;

// ---------------------------------------------------------------------------
// Categorical domains (must match the trained pipeline exactly)
// ---------------------------------------------------------------------------

export interface Option {
  value: string;
  label: string;
  description?: string;
}

export const TRAFFIC_LEVELS: Option[] = [
  { value: "Low", label: "Low", description: "Free-flowing roads" },
  { value: "Medium", label: "Medium", description: "Moderate congestion" },
  { value: "High", label: "High", description: "Heavy congestion" },
];

export const WEATHER_CONDITIONS: Option[] = [
  { value: "Clear", label: "Clear", description: "Dry and visible" },
  { value: "Foggy", label: "Foggy", description: "Reduced visibility" },
  { value: "Rainy", label: "Rainy", description: "Wet roads, slower travel" },
  { value: "Snowy", label: "Snowy", description: "Severe conditions" },
  { value: "Windy", label: "Windy", description: "Gusty winds" },
];

export const TIME_OF_DAY: Option[] = [
  { value: "Morning", label: "Morning", description: "06:00 – 12:00" },
  { value: "Afternoon", label: "Afternoon", description: "12:00 – 17:00" },
  { value: "Evening", label: "Evening", description: "17:00 – 22:00" },
  { value: "Night", label: "Night", description: "22:00 – 06:00" },
];

export const VEHICLE_TYPES: Option[] = [
  { value: "Bike", label: "Bike", description: "Fast in traffic" },
  { value: "Scooter", label: "Scooter", description: "Balanced speed" },
  { value: "Car", label: "Car", description: "Best in bad weather" },
];

export function isOneOf(options: readonly Option[], value: unknown): boolean {
  return typeof value === "string" && options.some((o) => o.value === value);
}

// ---------------------------------------------------------------------------
// Feature schema used by the model pipeline
// ---------------------------------------------------------------------------

export const FEATURE_SCHEMA = {
  numeric: ["Distance_km", "Preparation_Time_min", "Courier_Experience_yrs"] as const,
  categorical: ["Weather", "Traffic_Level", "Time_of_Day", "Vehicle_Type"] as const,
} as const;

export type SlaStatus = "ON_TRACK" | "SLA_RISK";

export const SLA_LABELS: Record<SlaStatus, string> = {
  ON_TRACK: "Delivery On Track",
  SLA_RISK: "Delivery Delay Risk",
};
