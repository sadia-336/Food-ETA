"use client";

import { useState } from "react";
import PredictionForm from "@/components/PredictionForm";
import { ResultPanel, ResultPlaceholder, type PredictionResponse } from "@/components/ResultPanel";
import type { PredictionInput } from "@/lib/validation";

export default function PredictPage() {
  const [submitting,   setSubmitting]   = useState(false);
  const [serverError,  setServerError]  = useState<string | null>(null);
  const [result,       setResult]       = useState<PredictionResponse | null>(null);

  const handleSubmit = async (input: PredictionInput) => {
    setSubmitting(true);
    setServerError(null);
    try {
      const response = await fetch("/api/predict", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(input),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setServerError(
          data?.error ?? "The prediction service could not complete this request. Please try again.",
        );
        return;
      }
      setResult(data as PredictionResponse);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setServerError("Network error — check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-5">
      {/* Form panel */}
      <section
        className="rounded-xl p-5 sm:p-6 lg:col-span-3"
        style={{ background: "#111827", border: "1px solid #273244" }}
      >
        <header className="mb-6">
          <h2 className="text-[17px] font-semibold text-white">Delivery details</h2>
          <p className="mt-1 text-sm leading-relaxed" style={{ color: "#64748b" }}>
            The trained ML model uses these seven features. The indicative fee is computed from
            transparent rules and shown live.
          </p>
        </header>
        <PredictionForm
          submitting={submitting}
          serverError={serverError}
          onSubmit={handleSubmit}
        />
      </section>

      {/* Result panel */}
      <div className="space-y-5 lg:sticky lg:top-20 lg:col-span-2">
        {result ? (
          <ResultPanel result={result} onReset={() => setResult(null)} />
        ) : (
          <ResultPlaceholder />
        )}
      </div>
    </div>
  );
}
