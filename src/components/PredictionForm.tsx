"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import {
  TIME_OF_DAY,
  TRAFFIC_LEVELS,
  VEHICLE_TYPES,
  WEATHER_CONDITIONS,
} from "@/lib/config";
import { NumberField, SegmentedControl } from "@/components/ui";
import { calculateFee } from "@/lib/ml/fee";
import type { PredictionInput } from "@/lib/validation";
import { cn } from "@/lib/utils";
import { formatBDT } from "@/lib/utils";

export interface FormState {
  distanceKm: string;
  weather: string;
  trafficLevel: string;
  timeOfDay: string;
  vehicleType: string;
  preparationTimeMin: string;
  courierExperienceYrs: string;
}

export const DEFAULT_FORM: FormState = {
  distanceKm:           "4.5",
  weather:              "Clear",
  trafficLevel:         "Medium",
  timeOfDay:            "Evening",
  vehicleType:          "Bike",
  preparationTimeMin:   "12",
  courierExperienceYrs: "3",
};

export function parseFormToInput(form: FormState): PredictionInput | null {
  const distanceKm           = Number(form.distanceKm);
  const preparationTimeMin   = Number(form.preparationTimeMin);
  const courierExperienceYrs = Number(form.courierExperienceYrs);
  if (![distanceKm, preparationTimeMin, courierExperienceYrs].every(Number.isFinite)) return null;
  return {
    distanceKm,
    weather:              form.weather,
    trafficLevel:         form.trafficLevel,
    timeOfDay:            form.timeOfDay,
    vehicleType:          form.vehicleType,
    preparationTimeMin,
    courierExperienceYrs,
  };
}

export function validateForm(form: FormState): Record<string, string> {
  const errors: Record<string, string> = {};
  const distanceKm = Number(form.distanceKm);
  if (form.distanceKm.trim() === "" || !Number.isFinite(distanceKm)) {
    errors.distanceKm = "Enter the delivery distance.";
  } else if (distanceKm <= 0) {
    errors.distanceKm = "Distance must be greater than zero.";
  } else if (distanceKm > 200) {
    errors.distanceKm = "Distance must not exceed 200 km.";
  }
  const prep = Number(form.preparationTimeMin);
  if (form.preparationTimeMin.trim() === "" || !Number.isFinite(prep)) {
    errors.preparationTimeMin = "Enter the preparation time.";
  } else if (!Number.isInteger(prep)) {
    errors.preparationTimeMin = "Preparation time must be a whole number.";
  } else if (prep < 0 || prep > 240) {
    errors.preparationTimeMin = "Preparation time must be between 0 and 240 minutes.";
  }
  const exp = Number(form.courierExperienceYrs);
  if (form.courierExperienceYrs.trim() === "" || !Number.isFinite(exp)) {
    errors.courierExperienceYrs = "Enter courier experience.";
  } else if (exp < 0 || exp > 50) {
    errors.courierExperienceYrs = "Experience must be between 0 and 50 years.";
  }
  return errors;
}

export default function PredictionForm({
  submitting,
  serverError,
  onSubmit,
}: {
  submitting:   boolean;
  serverError:  string | null;
  onSubmit:     (input: PredictionInput) => void;
}) {
  const [form, setForm]     = useState<FormState>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (patch: Partial<FormState>) => setForm((prev) => ({ ...prev, ...patch }));

  const liveFee = useMemo(() => {
    const input = parseFormToInput(form);
    if (!input) return null;
    if (!Number.isFinite(input.distanceKm) || input.distanceKm <= 0) return null;
    return calculateFee(input);
  }, [form]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const found = validateForm(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const input = parseFormToInput(form);
    if (input) onSubmit(input);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-7">
      {/* Server error */}
      {serverError && (
        <div
          className="flex items-start gap-3 rounded-lg px-4 py-3 text-sm"
          style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)", color: "#fca5a5" }}
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      {/* Section: Numeric inputs */}
      <div>
        <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider" style={{ color: "#64748b" }}>
          Delivery Details
        </h3>
        <div className="grid gap-5 sm:grid-cols-2">
          <NumberField
            id="distanceKm"
            label="Distance"
            description="Straight-line delivery distance."
            value={form.distanceKm}
            onChange={(v) => set({ distanceKm: v })}
            error={errors.distanceKm}
            min={0.1} max={200} step={0.1}
            unit="km"
            placeholder="e.g. 4.5"
          />
          <NumberField
            id="preparationTimeMin"
            label="Preparation time"
            description="Time to pack the order."
            value={form.preparationTimeMin}
            onChange={(v) => set({ preparationTimeMin: v })}
            error={errors.preparationTimeMin}
            min={0} max={240} step={1}
            unit="min"
            placeholder="e.g. 12"
          />
          <NumberField
            id="courierExperienceYrs"
            label="Courier experience"
            description="Years the courier has delivered."
            value={form.courierExperienceYrs}
            onChange={(v) => set({ courierExperienceYrs: v })}
            error={errors.courierExperienceYrs}
            min={0} max={50} step={0.1}
            unit="yrs"
            placeholder="e.g. 3"
          />

          {/* Live fee preview */}
          <div
            className="flex flex-col justify-end rounded-lg p-4"
            style={{ background: "#172033", border: "1px solid #273244" }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: "#64748b" }}>
              Live indicative fee
            </p>
            {liveFee ? (
              <p className="text-2xl font-bold text-white">
                {formatBDT(liveFee.total)}
                <span className="ml-2 text-xs font-normal" style={{ color: "#64748b" }}>rule-based preview</span>
              </p>
            ) : (
              <p className="text-sm" style={{ color: "#475569" }}>Enter valid values to preview.</p>
            )}
          </div>
        </div>
      </div>

      {/* Divider */}
      <div style={{ borderTop: "1px solid #273244" }} />

      {/* Section: Conditions */}
      <div>
        <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider" style={{ color: "#64748b" }}>
          Delivery Conditions
        </h3>
        <div className="space-y-5">
          <SegmentedControl
            name="trafficLevel"
            label="Traffic level"
            description="Road congestion during the trip."
            options={TRAFFIC_LEVELS}
            value={form.trafficLevel}
            onChange={(v) => set({ trafficLevel: v })}
          />
          <SegmentedControl
            name="weather"
            label="Weather"
            description="Conditions expected during delivery."
            options={WEATHER_CONDITIONS}
            value={form.weather}
            onChange={(v) => set({ weather: v })}
          />
        </div>
      </div>

      {/* Section: Vehicle & Time */}
      <div>
        <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider" style={{ color: "#64748b" }}>
          Vehicle &amp; Timing
        </h3>
        <div className="grid gap-5 sm:grid-cols-2">
          <SegmentedControl
            name="timeOfDay"
            label="Time of day"
            options={TIME_OF_DAY}
            value={form.timeOfDay}
            onChange={(v) => set({ timeOfDay: v })}
          />
          <SegmentedControl
            name="vehicleType"
            label="Vehicle type"
            options={VEHICLE_TYPES}
            value={form.vehicleType}
            onChange={(v) => set({ vehicleType: v })}
          />
        </div>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={submitting}
        className={cn(
          "inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3.5 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-56",
        )}
        style={{ background: submitting ? "#c91f30" : "#e32636" }}
        onMouseEnter={(e) => { if (!submitting) e.currentTarget.style.background = "#c91f30"; }}
        onMouseLeave={(e) => { if (!submitting) e.currentTarget.style.background = "#e32636"; }}
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {submitting ? "Estimating…" : "Estimate Delivery Time"}
      </button>
    </form>
  );
}
