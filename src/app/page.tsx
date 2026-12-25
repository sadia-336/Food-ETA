"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  Clock,
  ListChecks,
  ShieldAlert,
  Timer,
} from "lucide-react";
import { APP, type SlaStatus } from "@/lib/config";
import { EmptyState, SlaBadge, StatCard } from "@/components/ui";
import {
  ChartCard,
  EtaDonutChart,
  TrafficLineChart,
  WeatherBarChart,
} from "@/components/charts";
import { formatBDT, formatDateTime } from "@/lib/utils";

interface AnalyticsPayload {
  hasData: boolean;
  totals: {
    count: number;
    avgEta: number;
    avgFee: number;
    slaRiskCount: number;
    onTrackCount: number;
    riskRate: number;
  };
  byTraffic: { name: string; count: number; avgEta: number; avgFee: number; riskRate: number }[];
  byWeather: { name: string; count: number; avgEta: number; avgFee: number; riskRate: number }[];
  slaDistribution: { name: string; value: number }[];
}

interface RecentPrediction {
  id: number;
  createdAt: string;
  distanceKm: number;
  weather: string;
  trafficLevel: string;
  predictedEtaMin: number;
  slaStatus: SlaStatus;
  estimatedFeeBdt: number;
}

function SkeletonCard() {
  return (
    <div
      className="rounded-xl p-5 animate-pulse"
      style={{ background: "#111827", border: "1px solid #273244", height: 112 }}
    />
  );
}

export default function DashboardPage() {
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [recent, setRecent] = useState<RecentPrediction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/analytics").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/predictions?limit=5").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([a, p]) => {
        if (cancelled) return;
        if (a) setAnalytics(a);
        if (p) setRecent(p.items ?? []);
      })
      .catch(() => undefined)
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const t = analytics?.totals;
  const hasData = Boolean(analytics?.hasData);

  return (
    <div className="space-y-6">

      {/* ── Hero banner ── */}
      <div
        className="relative overflow-hidden rounded-xl"
        style={{ background: "#111827", border: "1px solid #273244", minHeight: 180 }}
      >
        {/* Background atmosphere — purely CSS, no AI illustration */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(135deg, #080d18 0%, #111827 40%, #1a0a0e 100%)",
          }}
          aria-hidden="true"
        />
        {/* Red glow behind the right side */}
        <div
          className="absolute right-0 top-0 h-full w-1/2 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at 80% 50%, rgba(227,38,54,0.08) 0%, transparent 65%)",
          }}
          aria-hidden="true"
        />
        {/* Dashed route line decoration */}
        <svg
          className="absolute right-10 top-6 opacity-10 hidden sm:block"
          width="180"
          height="140"
          viewBox="0 0 180 140"
          fill="none"
          aria-hidden="true"
        >
          <path d="M10 130 Q60 60 100 50 Q140 40 170 10" stroke="#e32636" strokeWidth="2" strokeDasharray="6 5" />
          <circle cx="10"  cy="130" r="5"  fill="#e32636" />
          <circle cx="170" cy="10"  r="5"  fill="#e32636" />
          <path d="M165 5 L175 10 L165 15" stroke="#e32636" strokeWidth="1.5" fill="none" />
        </svg>

        {/* Content */}
        <div className="relative z-10 p-7 sm:p-8">
          <h1
            className="text-[26px] sm:text-[30px] font-bold leading-tight tracking-tight text-white max-w-lg"
          >
            Food Delivery <span style={{ color: "#e32636" }}>ETA</span> &amp;{" "}
            Dynamic Fee Estimator
          </h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed" style={{ color: "#94a3b8" }}>
            Get accurate delivery time predictions and transparent fee estimates powered by Machine Learning.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/predict"
              className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-colors"
              style={{ background: "#e32636" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#c91f30"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "#e32636"; }}
            >
              <Timer className="h-4 w-4" aria-hidden="true" />
              Estimate Delivery Time
            </Link>
            <Link
              href="/analytics"
              className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium text-white transition-colors"
              style={{ background: "transparent", border: "1px solid #273244" }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#e32636"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#273244"; }}
            >
              View Analytics
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Bottom red accent line */}
        <div
          className="absolute bottom-0 left-0 right-0 h-px"
          style={{ background: "linear-gradient(to right, transparent, rgba(227,38,54,0.4), transparent)" }}
          aria-hidden="true"
        />
      </div>

      {/* ── KPI cards ── */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={ListChecks}
            label="Total Predictions"
            value={String(t?.count ?? 0)}
            hint={hasData ? "Stored in prediction history" : "No predictions yet"}
            iconColor="#e32636"
            iconBg="rgba(227,38,54,0.12)"
          />
          <StatCard
            icon={Clock}
            label="Average Predicted ETA"
            value={hasData ? `${t!.avgEta} min` : "—"}
            hint={hasData ? "Across all saved predictions" : "Run your first prediction"}
            iconColor="#f59e0b"
            iconBg="rgba(245,158,11,0.12)"
          />
          <StatCard
            icon={ShieldAlert}
            label="SLA Risk Count"
            value={String(t?.slaRiskCount ?? 0)}
            hint={hasData
              ? `${Math.round((t!.riskRate ?? 0) * 100)}% exceed the 60-min threshold`
              : "Predictions over 60 min appear here"}
            iconColor="#f59e0b"
            iconBg="rgba(245,158,11,0.12)"
          />
          <StatCard
            icon={Banknote}
            label="Average Indicative Fee"
            value={hasData ? formatBDT(t!.avgFee) : "—"}
            hint="Rule-based estimate, not ML-generated"
            iconColor="#8b5cf6"
            iconBg="rgba(139,92,246,0.12)"
          />
        </div>
      )}

      {/* ── Charts row ── */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* ETA Distribution (donut) */}
        <ChartCard
          title="ETA Distribution"
          subtitle="SLA on-track vs delay-risk split"
          icon={
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 2v10l6 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
            </svg>
          }
        >
          {loading
            ? <div className="h-40 animate-pulse rounded-lg" style={{ background: "#172033" }} />
            : <EtaDonutChart data={analytics?.slaDistribution ?? []} />
          }
        </ChartCard>

        {/* Traffic Impact (line) */}
        <ChartCard
          title="Traffic Impact"
          subtitle="Average predicted ETA by traffic level"
          icon={
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="12" width="4" height="8" rx="1" fill="currentColor"/>
              <rect x="10" y="8" width="4" height="12" rx="1" fill="currentColor"/>
              <rect x="18" y="4" width="4" height="16" rx="1" fill="currentColor"/>
            </svg>
          }
        >
          {loading
            ? <div className="h-52 animate-pulse rounded-lg" style={{ background: "#172033" }} />
            : <TrafficLineChart data={analytics?.byTraffic ?? []} />
          }
        </ChartCard>
      </div>

      {/* ── Weather + Recent Predictions ── */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Weather Impact */}
        <ChartCard
          title="Weather Impact"
          subtitle="Average predicted ETA by weather condition"
          icon={
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" stroke="currentColor" strokeWidth="1.8"/>
            </svg>
          }
        >
          {loading
            ? <div className="h-52 animate-pulse rounded-lg" style={{ background: "#172033" }} />
            : <WeatherBarChart data={analytics?.byWeather ?? []} />
          }
        </ChartCard>

        {/* Recent Predictions */}
        <section
          className="rounded-xl overflow-hidden"
          style={{ background: "#111827", border: "1px solid #273244" }}
        >
          <header
            className="flex items-center justify-between gap-3 px-5 py-4"
            style={{ borderBottom: "1px solid #273244" }}
          >
            <div className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ color: "#e32636" }}>
                <circle cx="12" cy="12" r="10" stroke="#e32636" strokeWidth="1.8"/>
                <path d="M12 6v6l4 2" stroke="#e32636" strokeWidth="1.8" strokeLinecap="round"/>
              </svg>
              <h2 className="text-[14px] font-semibold text-white">Recent Predictions</h2>
            </div>
            <Link
              href="/history"
              className="inline-flex items-center gap-1 text-xs font-medium transition-colors"
              style={{ color: "#e32636" }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "#f04050"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "#e32636"; }}
            >
              View All <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </header>

          {loading ? (
            <div className="flex items-center justify-center py-10 text-sm" style={{ color: "#64748b" }}>
              Loading…
            </div>
          ) : recent.length === 0 ? (
            <EmptyState
              icon={Timer}
              title="No predictions yet"
              description="Run your first estimate and it will appear here."
              action={
                <Link
                  href="/predict"
                  className="rounded-lg px-4 py-2 text-sm font-semibold text-white"
                  style={{ background: "#e32636" }}
                >
                  Make a prediction
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: "1px solid #1e2d45" }}>
                    {["Time", "Distance", "Traffic", "Weather", "ETA", "Status", "Fee"].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider"
                        style={{ color: "#64748b" }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recent.map((p, idx) => (
                    <tr
                      key={p.id}
                      className="transition-colors hover:bg-[#172033]"
                      style={{ borderBottom: idx < recent.length - 1 ? "1px solid #1e2d45" : "none" }}
                    >
                      <td className="px-4 py-3 text-xs" style={{ color: "#64748b" }}>
                        {formatDateTime(p.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-sm text-white">{p.distanceKm} km</td>
                      <td className="px-4 py-3 text-sm" style={{ color: "#94a3b8" }}>{p.trafficLevel}</td>
                      <td className="px-4 py-3 text-sm" style={{ color: "#94a3b8" }}>{p.weather}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-white">{Math.round(p.predictedEtaMin)} min</td>
                      <td className="px-4 py-3">
                        <SlaBadge status={p.slaStatus} />
                      </td>
                      <td className="px-4 py-3 text-sm" style={{ color: "#94a3b8" }}>
                        {formatBDT(p.estimatedFeeBdt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
