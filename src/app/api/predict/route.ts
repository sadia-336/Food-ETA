/**
 * POST /api/predict
 *
 * Validates the input, runs the trained ML pipeline, computes the SLA
 * status and the indicative rule-based fee, persists the prediction to
 * history (if DB is available), and returns everything the result panel needs.
 *
 * Database failure is intentionally non-fatal: a valid ML prediction is
 * always returned. If the DB is unavailable, predictionId will be null and
 * the response will include a dbWarning message.
 */

import { NextResponse } from "next/server";
import { SLA_CONFIG, type SlaStatus } from "@/lib/config";
import { predictDeliveryTime } from "@/lib/ml/predict";
import { calculateFee } from "@/lib/ml/fee";
import { validatePredictionInput } from "@/lib/validation";
import { db, DB_UNAVAILABLE } from "@/db";
import { predictions } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON.", errors: { body: "Invalid JSON." } },
      { status: 400 },
    );
  }

  const validation = validatePredictionInput(body);
  if (!validation.ok) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields and try again.", errors: validation.errors },
      { status: 422 },
    );
  }
  const input = validation.input;

  // Run ML prediction — this must never fail silently
  let prediction: ReturnType<typeof predictDeliveryTime>;
  let fee: ReturnType<typeof calculateFee>;
  try {
    prediction = predictDeliveryTime(input);
    fee = calculateFee(input);
  } catch (error) {
    console.error("Prediction engine error:", error);
    return NextResponse.json(
      {
        error:
          "The prediction service could not complete this request. The model artifact may be missing or corrupted. Run `python scripts/train_model.py` to regenerate it.",
      },
      { status: 500 },
    );
  }

  const slaStatus: SlaStatus =
    prediction.etaMin > SLA_CONFIG.thresholdMin ? "SLA_RISK" : "ON_TRACK";

  // Persist to database — failure is non-fatal, prediction is still returned
  let predictionId: number | null = null;
  let dbWarning: string | null = null;

  if (DB_UNAVAILABLE) {
    dbWarning =
      "Database is not configured (DATABASE_URL missing). Prediction history is unavailable. Set DATABASE_URL in .env to enable persistence.";
  } else if (db) {
    try {
      const [saved] = await db
        .insert(predictions)
        .values({
          distanceKm: input.distanceKm,
          weather: input.weather,
          trafficLevel: input.trafficLevel,
          timeOfDay: input.timeOfDay,
          vehicleType: input.vehicleType,
          preparationTimeMin: input.preparationTimeMin,
          courierExperienceYrs: input.courierExperienceYrs,
          predictedEtaMin: prediction.etaMin,
          slaThresholdMin: SLA_CONFIG.thresholdMin,
          slaStatus,
          estimatedFeeBdt: fee.total,
          feeBreakdownJson: JSON.stringify(fee.breakdown),
        })
        .returning();
      predictionId = saved.id;
    } catch (error) {
      console.error("[db] Failed to save prediction:", error);
      dbWarning =
        "Prediction was computed successfully but could not be saved to history. Check your DATABASE_URL and ensure the table exists (`npx drizzle-kit push`).";
    }
  }

  return NextResponse.json({
    predictionId,
    createdAt: new Date().toISOString(),
    predictedEtaMin: prediction.etaMin,
    slaStatus,
    slaThresholdMin: SLA_CONFIG.thresholdMin,
    modelName: prediction.modelName,
    fee,
    input,
    ...(dbWarning ? { dbWarning } : {}),
  });
}
