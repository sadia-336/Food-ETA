"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Banknote, Gauge, History, ListChecks, Loader2, Timer } from "lucide-react";
import {
  ChartCard,
  GroupAvgChart,
  EtaDonutChart,
  TrendChart,
  EtaHistogramChart,
} from "@/components/charts";
import { EmptyState, StatCard } from "@/components/ui";
import { formatBDT } from "@/lib/utils";

interface AnalyticsPayload {
  hasData:         boolean;
  slaThresholdMin: number;
  totals: {
    count:        number;
    avgEta:       number;
    avgFee:       number;
    slaRiskCount: number;
    onTrackCount: number;
    riskRate:     number;
  };
  byTraffic:   { name: string; count: number; avgEta: number; avgFee: number; riskRate: number }[];
  byWeather:   { name: string; count: number; avgEta: number; avgFee: number; riskRate: number }[];
  byTimeOfDay: { name: string; count: number; avgEta: number; avgFee: number; riskRate: number }[];
  byVehicle:   { name: string; count: number; avgEta: number; avgFee: number; riskRate: number }[];
  slaDistribution: { name: string; value: number }[];
  trend:       { date: string; label: string; count: number; avgEta: number; avgFee: number }[];
  etaHistogram: { label: string; count: number }[];
}

export default function AnalyticsPage() {
  const [data,    setData]    = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/analytics")
      .then((r) => {
        if (!r.ok) throw new Error("analytics failed");
        return r.json();
      })
      .then((json) => { if (!cancelled) setData(json); })
      .catch(() => { if (!cancelled) setError("Could not load analytics. Please try again."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div
        className="flex items-center justify-center gap-2 py-16 text-sm"
        style={{ color: "#64748b" }}
      >
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Computing analytics…
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="rounded-xl px-5 py-4 text-sm"
        style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)", color: "#fca5a5" }}
        role="alert"
      >
        {error}
      </div>
    );
  }

  if (!data?.hasData) {
    return (
      <section className="rounded-xl" style={{ background: "#111827", border: "1px solid #273244" }}>
        <EmptyState
          icon={History}
          title="No analytics yet"
          description="Analytics are computed from real stored predictions only. Make a few predictions and trends, distributions and comparisons will appear here."
          action={
            <Link
              href="/predict"
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white"
              style={{ background: "#e32636" }}
            >
              <Timer className="h-4 w-4" aria-hidden="true" /> Make a prediction
            </Link>
          }
        />
      </section>
    );
  }

  const t = data.totals;
  return (
    <div className="space-y-6">
      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={ListChecks}
          label="Total Predictions"
          value={String(t.count)}
          hint="Stored in history"
          iconColor="#e32636"
          iconBg="rgba(227,38,54,0.12)"
        />
        <StatCard
          icon={Gauge}
          label="Average ETA"
          value={`${t.avgEta} min`}
          hint={`SLA threshold: ${data.slaThresholdMin} min`}
          iconColor="#8b5cf6"
          iconBg="rgba(139,92,246,0.12)"
        />
        <StatCard
          icon={Banknote}
          label="Avg Indicative Fee"
          value={formatBDT(t.avgFee)}
          hint="Rule-based estimate"
          iconColor="#10b981"
          iconBg="rgba(16,185,129,0.12)"
        />
        <StatCard
          icon={History}
          label="SLA Risk Rate"
          value={`${Math.round(t.riskRate * 100)}%`}
          hint={`${t.slaRiskCount} of ${t.count} predictions over ${data.slaThresholdMin} min`}
          iconColor="#f59e0b"
          iconBg="rgba(245,158,11,0.12)"
        />
      </div>

      {/* Trend */}
      <ChartCard title="Prediction activity — last 14 days" subtitle="Volume and average predicted ETA per day">
        <TrendChart data={data.trend} />
      </ChartCard>

      {/* Donut + ETA histogram */}
      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard title="SLA risk distribution" subtitle="Share of predictions above the SLA threshold">
          <EtaDonutChart data={data.slaDistribution} />
        </ChartCard>
        <ChartCard title="ETA distribution" subtitle="How predicted delivery times are spread">
          <EtaHistogramChart data={data.etaHistogram} />
        </ChartCard>
      </div>

      {/* Traffic + Weather */}
      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard title="Average ETA by traffic level" subtitle="How congestion shifts predictions">
          <GroupAvgChart data={data.byTraffic} metric="avgEta" metricLabel="min" color="#e32636" />
        </ChartCard>
        <ChartCard title="Weather impact" subtitle="Average predicted ETA by weather condition">
          <GroupAvgChart data={data.byWeather} metric="avgEta" metricLabel="min" color="#3b82f6" />
        </ChartCard>
      </div>

      {/* Time of day + Vehicle */}
      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard title="Time of day impact" subtitle="Average predicted ETA by departure window">
          <GroupAvgChart data={data.byTimeOfDay} metric="avgEta" metricLabel="min" color="#8b5cf6" />
        </ChartCard>
        <ChartCard title="Vehicle comparison" subtitle="Average predicted ETA by vehicle type">
          <GroupAvgChart data={data.byVehicle} metric="avgEta" metricLabel="min" color="#10b981" />
        </ChartCard>
      </div>

      {/* Fee by traffic */}
      <ChartCard title="Average indicative fee by traffic level" subtitle="Fee rises with the high-traffic surcharge">
        <GroupAvgChart data={data.byTraffic} metric="avgFee" metricLabel="BDT" color="#f59e0b" />
      </ChartCard>

      <p className="text-xs" style={{ color: "#475569" }}>
        All figures computed from predictions currently stored in history. Clearing history resets
        every chart on this page.
      </p>
    </div>
  );
}
