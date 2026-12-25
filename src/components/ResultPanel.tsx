"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  History,
  RotateCcw,
  Timer,
} from "lucide-react";
import { SLA_CONFIG, type SlaStatus } from "@/lib/config";
import { FeeBreakdown, SlaBadge } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";
import type { FeeEstimate } from "@/lib/ml/fee";
import type { PredictionInput } from "@/lib/validation";

export interface PredictionResponse {
  predictionId:     number | null;
  createdAt:        string;
  predictedEtaMin:  number;
  slaStatus:        SlaStatus;
  slaThresholdMin:  number;
  modelName:        string;
  fee:              FeeEstimate;
  input:            PredictionInput;
  dbWarning?:       string;
}

export function ResultPanel({
  result,
  onReset,
}: {
  result:  PredictionResponse;
  onReset: () => void;
}) {
  const risk       = result.slaStatus === "SLA_RISK";
  const eta        = result.predictedEtaMin;
  const threshold  = result.slaThresholdMin;
  const overBy     = Math.max(0, Math.round(eta - threshold));
  const fillPct    = Math.min(100, Math.max(4, (eta / Math.max(threshold * 1.6, eta)) * 100));

  const summary: { label: string; value: string }[] = [
    { label: "Distance",           value: `${result.input.distanceKm} km` },
    { label: "Traffic",            value: result.input.trafficLevel },
    { label: "Weather",            value: result.input.weather },
    { label: "Time of day",        value: result.input.timeOfDay },
    { label: "Vehicle",            value: result.input.vehicleType },
    { label: "Preparation",        value: `${result.input.preparationTimeMin} min` },
    { label: "Courier experience", value: `${result.input.courierExperienceYrs} yrs` },
  ];

  return (
    <div
      className="rounded-xl overflow-hidden animate-rise"
      style={{ border: `1px solid ${risk ? "rgba(245,158,11,0.3)" : "rgba(16,185,129,0.3)"}` }}
      aria-live="polite"
    >
      {/* SLA header */}
      <div
        className="flex items-start gap-3 px-5 py-4"
        style={{
          background: risk ? "rgba(245,158,11,0.08)" : "rgba(16,185,129,0.08)",
          borderBottom: `1px solid ${risk ? "rgba(245,158,11,0.2)" : "rgba(16,185,129,0.2)"}`,
        }}
      >
        {risk
          ? <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "#f59e0b" }} aria-hidden="true" />
          : <CheckCircle2  className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "#10b981" }} aria-hidden="true" />
        }
        <div>
          <p className="text-sm font-semibold" style={{ color: risk ? "#fbbf24" : "#34d399" }}>
            {risk ? "Delivery Delay Risk" : "Delivery On Track"}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed" style={{ color: "#64748b" }}>
            {risk
              ? `Predicted ETA exceeds the ${threshold}-minute SLA threshold by ${overBy} min.`
              : `Predicted ETA is within the ${threshold}-minute SLA threshold.`}
          </p>
        </div>
      </div>

      <div className="space-y-5 p-5" style={{ background: "#111827" }}>
        {/* ETA headline */}
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: "#64748b" }}>
            <Timer className="h-3.5 w-3.5" aria-hidden="true" /> Predicted delivery time
          </p>
          <p className="text-[48px] font-bold leading-none tracking-tight text-white">
            {Math.round(eta)}
            <span className="ml-2 text-lg font-normal" style={{ color: "#64748b" }}>minutes</span>
          </p>
          {/* Progress bar */}
          <div className="mt-4" aria-hidden="true">
            <div
              className="relative h-2 overflow-hidden rounded-full"
              style={{ background: "#1e2d45" }}
            >
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${fillPct}%`,
                  background: risk ? "#f59e0b" : "#10b981",
                }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[11px]" style={{ color: "#475569" }}>
              <span>0 min</span>
              <span style={{ color: risk ? "#f59e0b" : "#10b981" }} className="font-medium">
                SLA: {threshold} min
              </span>
              <span>{Math.round(eta)} min</span>
            </div>
          </div>
        </div>

        {/* Badges row */}
        <div className="flex flex-wrap items-center gap-2">
          <SlaBadge status={result.slaStatus} />
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs"
            style={{ background: "#172033", border: "1px solid #273244", color: "#94a3b8" }}
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDateTime(result.createdAt)}
          </span>
          <span
            className="inline-flex items-center rounded-full px-2.5 py-1 text-xs"
            style={{ background: "#172033", border: "1px solid #273244", color: "#94a3b8" }}
          >
            {result.modelName}
          </span>
        </div>

        {/* Fee breakdown */}
        <div style={{ borderTop: "1px solid #273244", paddingTop: "1.25rem" }}>
          <FeeBreakdown breakdown={result.fee.breakdown} total={result.fee.total} />
        </div>

        {/* Input summary */}
        <div>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "#64748b" }}>
            Input summary
          </p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            {summary.map((item) => (
              <div key={item.label}>
                <dt className="text-[11px]" style={{ color: "#475569" }}>{item.label}</dt>
                <dd className="text-sm font-medium text-white">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* DB warning */}
        {result.dbWarning && (
          <p className="text-xs rounded-lg px-3 py-2" style={{ background: "rgba(245,158,11,0.08)", color: "#f59e0b", border: "1px solid rgba(245,158,11,0.2)" }}>
            {result.dbWarning}
          </p>
        )}

        {/* Actions */}
        <div
          className="flex flex-col gap-2 pt-3 sm:flex-row"
          style={{ borderTop: "1px solid #273244" }}
        >
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-colors"
            style={{ background: "#172033", border: "1px solid #273244" }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#e32636"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#273244"; }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            New prediction
          </button>
          <Link
            href="/history"
            className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors"
            style={{ background: "#e32636" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "#c91f30"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "#e32636"; }}
          >
            <History className="h-4 w-4" aria-hidden="true" />
            View history
          </Link>
        </div>

        <p className="text-[11px]" style={{ color: "#475569" }}>
          {result.predictionId
            ? `Saved as prediction #${result.predictionId} · `
            : ""}
          SLA threshold is a demo setting ({SLA_CONFIG.thresholdMin} min).
        </p>
      </div>
    </div>
  );
}

export function ResultPlaceholder() {
  return (
    <div
      className="rounded-xl p-6 text-center"
      style={{
        background: "#111827",
        border: "1px dashed #273244",
      }}
    >
      <div
        className="mx-auto flex h-12 w-12 items-center justify-center rounded-full mb-4"
        style={{ background: "#172033", border: "1px solid #273244" }}
      >
        <Timer className="h-5 w-5" style={{ color: "#64748b" }} aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-white">No estimate yet</h3>
      <p className="mx-auto mt-1 max-w-xs text-sm leading-relaxed" style={{ color: "#64748b" }}>
        Fill in the delivery details and press{" "}
        <span className="font-medium text-white">Estimate Delivery Time</span> to see the ML
        prediction, SLA status and indicative fee here.
      </p>
    </div>
  );
}
