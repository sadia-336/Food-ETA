/**
 * GET    /api/predictions — searchable, filterable, sortable history.
 * DELETE /api/predictions — clear all history (returns the deleted count).
 */

import { NextResponse } from "next/server";
import { db, DB_UNAVAILABLE } from "@/db";
import { predictions } from "@/db/schema";
import { fetchPredictions, parseFilters, serializePrediction } from "@/lib/predictions-query";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (DB_UNAVAILABLE || !db) {
    return NextResponse.json({
      items: [],
      total: 0,
      limit: 50,
      offset: 0,
      dbWarning: "Database is not configured. Set DATABASE_URL in .env to enable prediction history.",
    });
  }

  try {
    const filters = parseFilters(new URL(request.url).searchParams);
    const { rows, total } = await fetchPredictions(filters);
    return NextResponse.json({
      items: rows.map(serializePrediction),
      total,
      limit: filters.limit ?? 50,
      offset: filters.offset ?? 0,
    });
  } catch (error) {
    console.error("Failed to load predictions:", error);
    return NextResponse.json({ error: "Could not load prediction history." }, { status: 500 });
  }
}

export async function DELETE() {
  if (DB_UNAVAILABLE || !db) {
    return NextResponse.json({
      error: "Database is not configured. Set DATABASE_URL in .env.",
      deletedCount: 0,
    }, { status: 503 });
  }

  try {
    const result = await db.delete(predictions).returning({ id: predictions.id });
    return NextResponse.json({ deletedCount: result.length });
  } catch (error) {
    console.error("Failed to clear predictions:", error);
    return NextResponse.json({ error: "Could not clear prediction history." }, { status: 500 });
  }
}
