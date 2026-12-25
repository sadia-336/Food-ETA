/**
 * GET /api/model-info
 * Returns the measured benchmark report (model/metrics.json) plus the
 * live artifact summary. Nothing is fabricated: the About page renders
 * exactly what the training run recorded.
 */

import { NextResponse } from "next/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getModelInfo } from "@/lib/ml/predict";

export const dynamic = "force-dynamic";

let cachedReport: unknown = null;

export async function GET() {
  try {
    if (!cachedReport) {
      const raw = readFileSync(join(process.cwd(), "model", "metrics.json"), "utf-8");
      cachedReport = JSON.parse(raw);
    }
    return NextResponse.json({ report: cachedReport, artifact: getModelInfo() });
  } catch (error) {
    console.error("Model info unavailable:", error);
    return NextResponse.json(
      {
        error:
          "Model report not found. Expected model/metrics.json — run `python3 scripts/train_model.py` to generate it.",
        artifact: getModelInfo(),
      },
      { status: 503 },
    );
  }
}
