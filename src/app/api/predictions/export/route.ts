/**
 * GET /api/predictions/export — CSV download of prediction history.
 * Honours the same filters as the list endpoint (q, sla, from, to).
 */

import { NextResponse } from "next/server";
import { fetchPredictions, parseFilters } from "@/lib/predictions-query";

export const dynamic = "force-dynamic";

function csvCell(value: unknown): string {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET(request: Request) {
  try {
    const filters = parseFilters(new URL(request.url).searchParams);
    const { rows } = await fetchPredictions({ ...filters, limit: 500, offset: 0 });

    const header = [
      "prediction_id",
      "created_at",
      "distance_km",
      "weather",
      "traffic_level",
      "time_of_day",
      "vehicle_type",
      "preparation_time_min",
      "courier_experience_yrs",
      "predicted_eta_min",
      "sla_threshold_min",
      "sla_status",
      "estimated_fee_bdt",
      "fee_breakdown_json",
    ];

    const lines = rows.map((row) =>
      [
        row.id,
        row.createdAt.toISOString(),
        row.distanceKm,
        row.weather,
        row.trafficLevel,
        row.timeOfDay,
        row.vehicleType,
        row.preparationTimeMin,
        row.courierExperienceYrs,
        row.predictedEtaMin,
        row.slaThresholdMin,
        row.slaStatus,
        row.estimatedFeeBdt,
        row.feeBreakdownJson,
      ]
        .map(csvCell)
        .join(","),
    );

    const csv = `\uFEFF${[header.join(","), ...lines].join("\r\n")}\r\n`;
    const stamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="prediction-history-${stamp}.csv"`,
      },
    });
  } catch (error) {
    console.error("CSV export failed:", error);
    return NextResponse.json({ error: "Could not export prediction history." }, { status: 500 });
  }
}
