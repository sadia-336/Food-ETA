/**
 * GET /api/analytics
 *
 * Every number is computed from stored predictions — no synthetic or
 * placeholder data. Returns empty collections when history is empty so
 * the UI can show a clean empty state. Returns a clear error when the
 * database is not configured rather than crashing.
 */

import { NextResponse } from "next/server";
import { db, DB_UNAVAILABLE } from "@/db";
import { predictions } from "@/db/schema";
import { desc } from "drizzle-orm";
import { SLA_CONFIG } from "@/lib/config";
import { TRAFFIC_LEVELS, WEATHER_CONDITIONS, TIME_OF_DAY, VEHICLE_TYPES } from "@/lib/config";

export const dynamic = "force-dynamic";

interface GroupStats {
  name: string;
  count: number;
  avgEta: number;
  avgFee: number;
  riskRate: number;
}

function summarise(rows: { predictedEtaMin: number; estimatedFeeBdt: number; slaStatus: string }[]): GroupStats {
  const count = rows.length;
  if (count === 0) return { name: "", count: 0, avgEta: 0, avgFee: 0, riskRate: 0 };
  return {
    name: "",
    count,
    avgEta: Math.round((rows.reduce((s, r) => s + r.predictedEtaMin, 0) / count) * 10) / 10,
    avgFee: Math.round((rows.reduce((s, r) => s + r.estimatedFeeBdt, 0) / count) * 10) / 10,
    riskRate: rows.filter((r) => r.slaStatus === "SLA_RISK").length / count,
  };
}

const EMPTY_RESPONSE = {
  hasData: false,
  slaThresholdMin: SLA_CONFIG.thresholdMin,
  totals: { count: 0, avgEta: 0, avgFee: 0, slaRiskCount: 0, onTrackCount: 0, riskRate: 0 },
  etaHistogram: [],
  byTraffic: [],
  byWeather: [],
  byTimeOfDay: [],
  byVehicle: [],
  slaDistribution: [],
  trend: [],
};

export async function GET() {
  if (DB_UNAVAILABLE || !db) {
    return NextResponse.json({
      ...EMPTY_RESPONSE,
      dbWarning:
        "Database is not configured. Set DATABASE_URL in .env and run `npx drizzle-kit push` to enable analytics.",
    });
  }

  try {
    const rows = await db.select().from(predictions).orderBy(desc(predictions.createdAt));

    if (rows.length === 0) {
      return NextResponse.json(EMPTY_RESPONSE);
    }

    const totals = {
      count: rows.length,
      avgEta: Math.round((rows.reduce((s, r) => s + r.predictedEtaMin, 0) / rows.length) * 10) / 10,
      avgFee: Math.round((rows.reduce((s, r) => s + r.estimatedFeeBdt, 0) / rows.length) * 10) / 10,
      slaRiskCount: rows.filter((r) => r.slaStatus === "SLA_RISK").length,
      onTrackCount: rows.filter((r) => r.slaStatus === "ON_TRACK").length,
      riskRate: rows.filter((r) => r.slaStatus === "SLA_RISK").length / rows.length,
    };

    const groupBy = (key: (r: (typeof rows)[number]) => string, order: string[]) =>
      order.map((name) => ({ ...summarise(rows.filter((r) => key(r) === name)), name }));

    const buckets = [
      { label: "0–15 min", min: 0, max: 15 },
      { label: "15–30 min", min: 15, max: 30 },
      { label: "30–45 min", min: 30, max: 45 },
      { label: "45–60 min", min: 45, max: 60 },
      { label: "60–90 min", min: 60, max: 90 },
      { label: "90+ min", min: 90, max: Infinity },
    ];
    const etaHistogram = buckets.map((b) => ({
      label: b.label,
      count: rows.filter((r) => r.predictedEtaMin >= b.min && r.predictedEtaMin < b.max).length,
    }));

    const days: { date: string; label: string; count: number; avgEta: number; avgFee: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - i);
      const next = new Date(day);
      next.setDate(next.getDate() + 1);
      const dayRows = rows.filter((r) => r.createdAt >= day && r.createdAt < next);
      days.push({
        date: day.toISOString().slice(0, 10),
        label: day.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
        count: dayRows.length,
        avgEta: dayRows.length
          ? Math.round((dayRows.reduce((s, r) => s + r.predictedEtaMin, 0) / dayRows.length) * 10) / 10
          : 0,
        avgFee: dayRows.length
          ? Math.round((dayRows.reduce((s, r) => s + r.estimatedFeeBdt, 0) / dayRows.length) * 10) / 10
          : 0,
      });
    }

    return NextResponse.json({
      hasData: true,
      slaThresholdMin: SLA_CONFIG.thresholdMin,
      totals,
      etaHistogram,
      byTraffic: groupBy((r) => r.trafficLevel, TRAFFIC_LEVELS.map((o) => o.value)),
      byWeather: groupBy((r) => r.weather, WEATHER_CONDITIONS.map((o) => o.value)),
      byTimeOfDay: groupBy((r) => r.timeOfDay, TIME_OF_DAY.map((o) => o.value)),
      byVehicle: groupBy((r) => r.vehicleType, VEHICLE_TYPES.map((o) => o.value)),
      slaDistribution: [
        { name: "On Track", value: totals.onTrackCount },
        { name: "SLA Risk", value: totals.slaRiskCount },
      ],
      trend: days,
    });
  } catch (error) {
    console.error("Analytics failed:", error);
    return NextResponse.json(
      { error: "Could not compute analytics. Database connection may be unavailable." },
      { status: 500 },
    );
  }
}
