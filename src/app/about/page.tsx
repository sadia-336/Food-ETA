"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  Database,
  Flame,
  Gauge,
  Loader2,
  Scale,
  Settings2,
  Target,
  Trophy,
} from "lucide-react";
import { APP, FEE_CONFIG, SLA_CONFIG } from "@/lib/config";
import { formatBDT } from "@/lib/utils";

interface Benchmark {
  model: string;
  mae:   number;
  rmse:  number;
  r2:    number;
}

interface Report {
  project:     string;
  trainedAt:   string;
  randomState: number;
  dataset: {
    source?:       string;
    url?:          string;
    type?:         string;
    nSamples:      number;
    trainSamples:  number;
    testSamples:   number;
    splitRatio:    string;
    seed:          number;
    description:   string;
    target:        string;
  };
  featureSchema: {
    featureOrder: string[];
    numeric:      string[];
    categorical:  string[];
    levels:       Record<string, string[]>;
  };
  preprocessing:  string;
  benchmarks:     Benchmark[];
  selectedModel:  string;
  selectedMetrics: Benchmark;
  hyperparameterTuning?: { method: string; bestParams: Record<string, unknown> };
}

const MODEL_DESCRIPTIONS: Record<string, string> = {
  "Multiple Linear Regression":
    "Baseline linear model — assumes each feature shifts ETA by a constant amount. Interpretable and fast.",
  "Ridge Regression":
    "Linear model with L2 regularisation to reduce overfitting on correlated features.",
  "Lasso Regression":
    "Linear model with L1 regularisation that can shrink weak features to zero.",
  "Random Forest Regressor":
    "Ensemble of decision trees that captures non-linear effects and feature interactions.",
  "Tuned Random Forest":
    "Random Forest with hyperparameters optimised via 3-fold GridSearchCV on training data only.",
};

/* Reusable section header */
function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <span style={{ color: "#e32636" }}>{icon}</span>
      <h2 className="text-[15px] font-semibold text-white">{title}</h2>
    </div>
  );
}

/* Reusable card wrapper */
function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <section
      className={`rounded-xl p-6 ${className ?? ""}`}
      style={{ background: "#111827", border: "1px solid #273244" }}
    >
      {children}
    </section>
  );
}

export default function AboutPage() {
  const [report,  setReport]  = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/model-info")
      .then((r) => {
        if (!r.ok) throw new Error("model-info unavailable");
        return r.json();
      })
      .then((data) => { if (!cancelled) setReport(data.report ?? null); })
      .catch(() => { if (!cancelled) setError("The model report could not be loaded."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm" style={{ color: "#64748b" }}>
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading model information…
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* ── Objective ── */}
      <Card>
        <SectionHeader icon={<Target className="h-4 w-4" />} title="Project objective" />
        <p className="text-sm leading-relaxed max-w-3xl" style={{ color: "#94a3b8" }}>
          {APP.fullName} predicts food delivery time from seven features using a trained
          scikit-learn pipeline, flags predictions that risk breaching an SLA, and estimates an
          indicative delivery fee with transparent business rules. Built as a university ML project
          demonstration that behaves like a production logistics tool.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            { icon: <Clock className="h-5 w-5" />, title: "ML ETA prediction", text: "A trained pipeline predicts delivery time in minutes from seven delivery features." },
            { icon: <Gauge className="h-5 w-5" />, title: "SLA monitoring", text: `Predictions over ${SLA_CONFIG.thresholdMin} minutes are flagged as delivery delay risk.` },
            { icon: <Banknote className="h-5 w-5" />, title: "Rule-based fees", text: "Fees follow transparent business rules — clearly labelled as indicative estimates, never ML-generated." },
          ].map((card) => (
            <div
              key={card.title}
              className="rounded-lg p-4"
              style={{ background: "#172033", border: "1px solid #273244" }}
            >
              <span style={{ color: "#e32636" }}>{card.icon}</span>
              <p className="mt-2.5 text-sm font-semibold text-white">{card.title}</p>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: "#64748b" }}>{card.text}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* ── Error ── */}
      {error && (
        <div
          className="rounded-xl px-5 py-4 text-sm"
          style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)", color: "#fca5a5" }}
          role="alert"
        >
          {error} The benchmark table requires{" "}
          <code className="font-mono">model/metrics.json</code> — run{" "}
          <code className="font-mono">python scripts/train_model.py</code> to generate it.
        </div>
      )}

      {/* ── Dataset ── */}
      <Card>
        <SectionHeader icon={<Database className="h-4 w-4" />} title="Dataset" />
        {report ? (
          <>
            <p className="text-sm leading-relaxed max-w-3xl" style={{ color: "#94a3b8" }}>
              {report.dataset.description}
            </p>
            {report.dataset.source && (
              <p className="mt-2 text-xs" style={{ color: "#64748b" }}>
                Source:{" "}
                <a
                  href={String(report.dataset.url ?? "#")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors"
                  style={{ color: "#e32636" }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = "#f04050"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = "#e32636"; }}
                >
                  {report.dataset.source}
                </a>
              </p>
            )}
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              {[
                { label: "Total samples",    value: String(report.dataset.nSamples) },
                { label: "Train / test split", value: report.dataset.splitRatio },
                { label: "Training samples", value: String(report.dataset.trainSamples) },
                { label: "Test samples",     value: String(report.dataset.testSamples) },
                { label: "Random seed",      value: String(report.dataset.seed) },
                { label: "Target column",    value: report.dataset.target },
                { label: "Feature count",    value: String(report.featureSchema.featureOrder.length) },
                {
                  label: "Trained on",
                  value: new Date(report.trainedAt).toLocaleDateString("en-GB", {
                    day: "numeric", month: "short", year: "numeric",
                  }),
                },
              ].map((item) => (
                <div key={item.label}>
                  <dt className="text-xs" style={{ color: "#475569" }}>{item.label}</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-white">{item.value}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p className="text-sm" style={{ color: "#64748b" }}>
            Dataset details will appear here once the model report is available.
          </p>
        )}
      </Card>

      {/* ── Benchmarks ── */}
      <Card>
        <SectionHeader icon={<Flame className="h-4 w-4" />} title="Model benchmarking" />
        <p className="text-sm max-w-3xl mb-5" style={{ color: "#64748b" }}>
          Four models trained on the same pipeline and evaluated on the held-out test set.
          Metrics recorded in <code className="font-mono text-xs">model/metrics.json</code>.
        </p>
        {report ? (
          <div className="overflow-x-auto rounded-lg" style={{ border: "1px solid #273244" }}>
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr style={{ borderBottom: "1px solid #273244" }}>
                  {["Model", "MAE (min)", "RMSE (min)", "R²", "Status"].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider"
                      style={{ color: "#64748b" }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.benchmarks.map((b, idx) => {
                  const selected = b.model === report.selectedModel;
                  return (
                    <tr
                      key={b.model}
                      style={{
                        background:   selected ? "rgba(227,38,54,0.05)" : "transparent",
                        borderBottom: idx < report.benchmarks.length - 1 ? "1px solid #1e2d45" : "none",
                      }}
                    >
                      <td className="px-4 py-3.5">
                        <span
                          className="font-medium text-sm"
                          style={{ color: selected ? "#fff" : "#e2e8f0" }}
                        >
                          {b.model}
                        </span>
                        <span
                          className="mt-0.5 block text-xs"
                          style={{ color: "#475569" }}
                        >
                          {MODEL_DESCRIPTIONS[b.model] ?? ""}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums" style={{ color: "#e2e8f0" }}>{b.mae.toFixed(3)}</td>
                      <td className="px-4 py-3.5 tabular-nums" style={{ color: "#e2e8f0" }}>{b.rmse.toFixed(3)}</td>
                      <td className="px-4 py-3.5 tabular-nums" style={{ color: "#e2e8f0" }}>{b.r2.toFixed(4)}</td>
                      <td className="px-4 py-3.5">
                        {selected ? (
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
                            style={{ background: "rgba(227,38,54,0.12)", color: "#f04050", border: "1px solid rgba(227,38,54,0.3)" }}
                          >
                            <Trophy className="h-3.5 w-3.5" aria-hidden="true" /> Selected
                          </span>
                        ) : (
                          <span className="text-xs" style={{ color: "#475569" }}>Benchmarked</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm" style={{ color: "#64748b" }}>Benchmark results unavailable.</p>
        )}
      </Card>

      {/* ── Selected model + Feature schema ── */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <SectionHeader icon={<Scale className="h-4 w-4" />} title="Selected model &amp; approach" />
          {report ? (
            <div className="space-y-3 text-sm" style={{ color: "#94a3b8" }}>
              <p>
                <span className="font-semibold text-white">{report.selectedModel}</span> was
                selected as the lowest-RMSE model on the hold-out test set.
              </p>
              <div className="rounded-lg p-4 space-y-2" style={{ background: "#172033", border: "1px solid #273244" }}>
                {[
                  ["MAE",  `${report.selectedMetrics.mae.toFixed(4)} min`],
                  ["RMSE", `${report.selectedMetrics.rmse.toFixed(4)} min`],
                  ["R²",   report.selectedMetrics.r2.toFixed(4)],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between">
                    <span className="text-xs" style={{ color: "#64748b" }}>{k}</span>
                    <span className="font-semibold text-white tabular-nums">{v}</span>
                  </div>
                ))}
              </div>
              <p>{report.preprocessing}</p>
              {report.hyperparameterTuning && (
                <p className="text-xs" style={{ color: "#64748b" }}>
                  Tuning: {report.hyperparameterTuning.method}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm" style={{ color: "#64748b" }}>Model details unavailable.</p>
          )}
        </Card>

        <Card>
          <SectionHeader icon={<Settings2 className="h-4 w-4" />} title="Feature schema" />
          {report ? (
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="mb-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "#64748b" }}>Numeric</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {report.featureSchema.numeric.map((f) => (
                    <code
                      key={f}
                      className="rounded px-2 py-0.5 font-mono text-xs text-white"
                      style={{ background: "#172033", border: "1px solid #273244" }}
                    >
                      {f}
                    </code>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="mb-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "#64748b" }}>Categorical</dt>
                <dd className="space-y-2">
                  {Object.entries(report.featureSchema.levels).map(([feature, levels]) => (
                    <div key={feature} className="flex flex-wrap items-center gap-1.5">
                      <code className="font-mono text-xs" style={{ color: "#94a3b8" }}>{feature}:</code>
                      {levels.map((level) => (
                        <code
                          key={level}
                          className="rounded px-2 py-0.5 font-mono text-xs text-white"
                          style={{ background: "#172033", border: "1px solid #273244" }}
                        >
                          {level}
                        </code>
                      ))}
                    </div>
                  ))}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm" style={{ color: "#64748b" }}>Feature schema unavailable.</p>
          )}
        </Card>
      </div>

      {/* ── Fee rules + SLA ── */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <SectionHeader icon={<Banknote className="h-4 w-4" />} title="Dynamic fee rules" />
          <p className="text-sm leading-relaxed mb-4" style={{ color: "#94a3b8" }}>
            The dataset has no fee column, so fees are <strong className="text-white">not</strong>{" "}
            ML predictions. They come from this transparent rule set configured in{" "}
            <code className="font-mono text-xs" style={{ color: "#94a3b8" }}>src/lib/config.ts</code>:
          </p>
          <dl className="space-y-2.5">
            {[
              { label: "Base fee",                                                   value: formatBDT(FEE_CONFIG.baseFee) },
              { label: "High traffic surcharge",                                     value: `+${formatBDT(FEE_CONFIG.highTrafficSurcharge)}` },
              { label: `Adverse weather (${FEE_CONFIG.adverseWeather.join(", ")})`, value: `+${formatBDT(FEE_CONFIG.adverseWeatherSurcharge)}` },
              { label: `Distance above ${FEE_CONFIG.distanceThresholdKm} km`,       value: `+${formatBDT(FEE_CONFIG.distanceSurcharge)}` },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-3 pb-2.5"
                style={{ borderBottom: "1px solid #1e2d45" }}
              >
                <dt className="text-sm" style={{ color: "#94a3b8" }}>{row.label}</dt>
                <dd className="font-semibold tabular-nums text-sm text-white">{row.value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <SectionHeader icon={<Gauge className="h-4 w-4" />} title="SLA logic" />
          <p className="text-sm leading-relaxed mb-4" style={{ color: "#94a3b8" }}>
            The demo SLA threshold is{" "}
            <strong className="text-white">{SLA_CONFIG.thresholdMin} minutes</strong>.
          </p>
          <ul className="space-y-3">
            <li className="flex gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "#10b981" }} aria-hidden="true" />
              <span className="text-sm" style={{ color: "#94a3b8" }}>
                ETA ≤ {SLA_CONFIG.thresholdMin} min →{" "}
                <span className="font-semibold" style={{ color: "#10b981" }}>Delivery On Track</span>
              </span>
            </li>
            <li className="flex gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "#f59e0b" }} aria-hidden="true" />
              <span className="text-sm" style={{ color: "#94a3b8" }}>
                ETA &gt; {SLA_CONFIG.thresholdMin} min →{" "}
                <span className="font-semibold" style={{ color: "#f59e0b" }}>Delivery Delay Risk</span>
              </span>
            </li>
          </ul>
          <p className="mt-4 text-xs leading-relaxed" style={{ color: "#475569" }}>
            {SLA_CONFIG.note}
          </p>
        </Card>
      </div>

      {/* ── Limitations ── */}
      <Card>
        <SectionHeader icon={<AlertTriangle className="h-4 w-4" style={{ color: "#f59e0b" }} />} title="Limitations" />
        <ul className="space-y-2.5 list-disc pl-5 text-sm leading-relaxed" style={{ color: "#94a3b8" }}>
          <li>Dataset is 1,000 records — a small sample. Predictions near the boundary of the training distribution carry higher uncertainty.</li>
          <li>Unobserved factors — road closures, courier incidents, live GPS speed — are not in the feature set, so predictions carry irreducible uncertainty.</li>
          <li>The model is static after training; it does not learn from new predictions. Retrain by running <code className="font-mono text-xs text-white">python scripts/train_model.py</code>.</li>
          <li>Linear Regression was selected on this dataset. It models a linear relationship between features and ETA. Non-linear interactions are not captured.</li>
          <li>Fees are indicative business rules only. They do not reflect any platform&apos;s actual pricing.</li>
          <li>The SLA threshold is a demo default ({SLA_CONFIG.thresholdMin} min) and should be set according to real business commitments.</li>
        </ul>
      </Card>

    </div>
  );
}
