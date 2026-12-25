/**
 * Shared filtering / sorting / pagination logic for prediction history.
 * Used by both the JSON list endpoint and the CSV export endpoint so the
 * two always agree.
 */

import { and, asc, desc, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import { predictions, type PredictionRow } from "@/db/schema";
import { db, DB_UNAVAILABLE } from "@/db";

export interface PredictionFilters {
  q?: string;
  sla?: string;
  from?: string;
  to?: string;
  sort?: string;
  order?: string;
  limit?: number;
  offset?: number;
}

type SortableColumn =
  | typeof predictions.createdAt
  | typeof predictions.predictedEtaMin
  | typeof predictions.estimatedFeeBdt
  | typeof predictions.distanceKm
  | typeof predictions.preparationTimeMin;

export const SORTABLE_COLUMNS: Record<string, SortableColumn> = {
  createdAt: predictions.createdAt,
  predictedEtaMin: predictions.predictedEtaMin,
  estimatedFeeBdt: predictions.estimatedFeeBdt,
  distanceKm: predictions.distanceKm,
  preparationTimeMin: predictions.preparationTimeMin,
};

export function buildWhere(filters: PredictionFilters): SQL[] {
  const conditions: SQL[] = [];

  if (filters.sla === "ON_TRACK" || filters.sla === "SLA_RISK") {
    conditions.push(sql`${predictions.slaStatus} = ${filters.sla}`);
  }

  if (filters.from) {
    const fromDate = new Date(filters.from);
    if (!Number.isNaN(fromDate.getTime())) {
      fromDate.setHours(0, 0, 0, 0);
      conditions.push(gte(predictions.createdAt, fromDate));
    }
  }
  if (filters.to) {
    const toDate = new Date(filters.to);
    if (!Number.isNaN(toDate.getTime())) {
      toDate.setHours(23, 59, 59, 999);
      conditions.push(lte(predictions.createdAt, toDate));
    }
  }

  if (filters.q && filters.q.trim()) {
    const term = `%${filters.q.trim()}%`;
    conditions.push(
      or(
        ilike(predictions.weather, term),
        ilike(predictions.trafficLevel, term),
        ilike(predictions.timeOfDay, term),
        ilike(predictions.vehicleType, term),
        sql`${predictions.id}::text ilike ${term}`,
      )!,
    );
  }

  return conditions;
}

export async function fetchPredictions(filters: PredictionFilters) {
  if (DB_UNAVAILABLE || !db) {
    return { rows: [] as PredictionRow[], total: 0 };
  }

  const column = SORTABLE_COLUMNS[filters.sort ?? ""] ?? predictions.createdAt;
  const direction = (filters.order ?? "desc").toLowerCase() === "asc" ? asc : desc;
  const where = buildWhere(filters);
  const whereClause = where.length ? and(...where) : undefined;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(predictions)
      .where(whereClause)
      .orderBy(direction(column))
      .limit(Math.min(Math.max(filters.limit ?? 50, 1), 500))
      .offset(Math.max(filters.offset ?? 0, 0)),
    db.select({ count: sql<number>`count(*)::int` }).from(predictions).where(whereClause),
  ]);

  return { rows: rows as PredictionRow[], total: totalResult[0]?.count ?? 0 };
}

export function parseFilters(searchParams: URLSearchParams): PredictionFilters {
  const num = (key: string) => {
    const raw = searchParams.get(key);
    const parsed = raw === null ? NaN : Number(raw);
    return Number.isFinite(parsed) ? parsed : undefined;
  };
  return {
    q: searchParams.get("q") ?? undefined,
    sla: searchParams.get("sla") ?? undefined,
    from: searchParams.get("from") ?? undefined,
    to: searchParams.get("to") ?? undefined,
    sort: searchParams.get("sort") ?? undefined,
    order: searchParams.get("order") ?? undefined,
    limit: num("limit"),
    offset: num("offset"),
  };
}

export function serializePrediction(row: PredictionRow) {
  let feeBreakdown: unknown = null;
  try {
    feeBreakdown = JSON.parse(row.feeBreakdownJson);
  } catch {
    feeBreakdown = null;
  }
  return { ...row, feeBreakdown };
}
