import {
  index,
  integer,
  pgTable,
  real,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * Prediction history.
 *
 * Mirrors the SQLite schema specified in the project brief, adapted to
 * PostgreSQL for the deployed Next.js runtime. No personal/customer data
 * is stored — only the model inputs and their computed outputs.
 *
 * Indexes:
 *   idx_predictions_created_at  — history list (newest first)
 *   idx_predictions_sla_status  — SLA filter in history + analytics
 *   idx_predictions_traffic     — analytics group-by
 *   idx_predictions_weather     — analytics group-by
 */
export const predictions = pgTable(
  "predictions",
  {
    id: serial("id").primaryKey(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    distanceKm: real("distance_km").notNull(),
    weather: text("weather").notNull(),
    trafficLevel: text("traffic_level").notNull(),
    timeOfDay: text("time_of_day").notNull(),
    vehicleType: text("vehicle_type").notNull(),
    preparationTimeMin: integer("preparation_time_min").notNull(),
    courierExperienceYrs: real("courier_experience_yrs").notNull(),
    predictedEtaMin: real("predicted_eta_min").notNull(),
    slaThresholdMin: real("sla_threshold_min").notNull(),
    slaStatus: text("sla_status").notNull(),
    estimatedFeeBdt: real("estimated_fee_bdt").notNull(),
    feeBreakdownJson: text("fee_breakdown_json").notNull(),
  },
  (t) => [
    index("idx_predictions_created_at").on(t.createdAt),
    index("idx_predictions_sla_status").on(t.slaStatus),
    index("idx_predictions_traffic").on(t.trafficLevel),
    index("idx_predictions_weather").on(t.weather),
  ],
);

export type PredictionRow = typeof predictions.$inferSelect;
export type NewPredictionRow = typeof predictions.$inferInsert;
