"use client";

import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState } from "@/components/ui";
import { BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";

/* ── Shared tooltip style ── */
const TT = {
  backgroundColor: "#0b1120",
  border:          "1px solid #273244",
  borderRadius:    "8px",
  fontSize:        "12px",
  color:           "#f1f5f9",
  boxShadow:       "0 10px 30px rgba(0,0,0,0.5)",
  padding:         "8px 12px",
};

/* ── Chart card wrapper ── */
export function ChartCard({
  title,
  subtitle,
  icon,
  children,
  className,
  action,
}: {
  title:     string;
  subtitle?: string;
  icon?:     ReactNode;
  children:  ReactNode;
  className?: string;
  action?:   ReactNode;
}) {
  return (
    <section
      className={cn("rounded-xl p-5", className)}
      style={{ background: "#111827", border: "1px solid #273244" }}
    >
      <header className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2">
            {icon && <span className="text-[#e32636]">{icon}</span>}
            <h2 className="text-[14px] font-semibold text-white">{title}</h2>
          </div>
          {subtitle && (
            <p className="mt-0.5 text-xs" style={{ color: "#64748b" }}>{subtitle}</p>
          )}
        </div>
        {action && <div>{action}</div>}
      </header>
      {children}
    </section>
  );
}

export function ChartEmpty({ message }: { message: string }) {
  return <EmptyState icon={BarChart3} title="No data yet" description={message} />;
}

/* ══════════════════════════════════════════════════
   ETA DISTRIBUTION — Doughnut/Pie (matches screenshot)
   ══════════════════════════════════════════════════ */
export function EtaDonutChart({ data }: { data: { name: string; value: number }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return <ChartEmpty message="SLA distribution appears after the first prediction." />;

  const onTrack   = data.find((d) => d.name === "On Track")?.value  ?? 0;
  const slaRisk   = data.find((d) => d.name === "SLA Risk")?.value  ?? 0;
  const pctOnTrack = total > 0 ? Math.round((onTrack / total) * 100) : 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6" role="img" aria-label="SLA status distribution">
      {/* Donut */}
      <div className="relative shrink-0" style={{ width: 160, height: 160 }}>
        <ResponsiveContainer width={160} height={160}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={54}
              outerRadius={74}
              paddingAngle={3}
              startAngle={90}
              endAngle={-270}
              stroke="none"
            >
              <Cell fill="#3b82f6" />
              <Cell fill="#e32636" />
            </Pie>
            <Tooltip contentStyle={TT} formatter={(v: unknown, n?: string | number) => [`${v} predictions`, String(n ?? "")]} />
          </PieChart>
        </ResponsiveContainer>
        {/* Centre label */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-white">{pctOnTrack}%</span>
          <span className="text-[11px]" style={{ color: "#94a3b8" }}>On Track</span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-col gap-3 text-sm">
        <div className="flex items-center justify-between gap-10">
          <span className="flex items-center gap-2 text-[#94a3b8]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3b82f6]" aria-hidden="true" />
            On Track<br />
            <span className="text-xs">(≤ 60 min)</span>
          </span>
          <span className="font-semibold text-white">{pctOnTrack}%</span>
        </div>
        <div className="flex items-center justify-between gap-10">
          <span className="flex items-center gap-2 text-[#94a3b8]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#e32636]" aria-hidden="true" />
            Delay Risk<br />
            <span className="text-xs">(&gt; 60 min)</span>
          </span>
          <span className="font-semibold text-white">{100 - pctOnTrack}%</span>
        </div>
        <div className="pt-1" style={{ borderTop: "1px solid #273244" }}>
          <span className="text-xs" style={{ color: "#64748b" }}>
            {onTrack} on track · {slaRisk} at risk
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   TRAFFIC IMPACT — Line chart (matches screenshot)
   ══════════════════════════════════════════════════ */
export function TrafficLineChart({
  data,
}: {
  data: { name: string; count: number; avgEta: number }[];
}) {
  const active = data.filter((d) => d.count > 0);
  if (active.length === 0) return <ChartEmpty message="Traffic impact appears after predictions are recorded." />;
  return (
    <div className="h-52 w-full" role="img" aria-label="Average ETA by traffic level line chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={active} margin={{ top: 8, right: 16, left: -20, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="name" axisLine={false} tickLine={false} />
          <YAxis axisLine={false} tickLine={false} domain={["auto", "auto"]} />
          <Tooltip
            contentStyle={TT}
            formatter={(v: unknown) => [`${v} min`, "Avg ETA"]}
          />
          <Line
            type="monotone"
            dataKey="avgEta"
            name="Avg ETA (min)"
            stroke="#e32636"
            strokeWidth={2.5}
            dot={{ fill: "#e32636", r: 5, strokeWidth: 0 }}
            activeDot={{ r: 7, fill: "#e32636" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   WEATHER IMPACT — Bar chart (matches screenshot)
   ══════════════════════════════════════════════════ */
export function WeatherBarChart({
  data,
}: {
  data: { name: string; count: number; avgEta: number }[];
}) {
  const active = data.filter((d) => d.count > 0);
  if (active.length === 0) return <ChartEmpty message="Weather impact appears after predictions are recorded." />;
  return (
    <div className="h-52 w-full" role="img" aria-label="Average ETA by weather condition bar chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={active} margin={{ top: 8, right: 8, left: -20, bottom: 0 }} barCategoryGap="30%">
          <CartesianGrid vertical={false} />
          <XAxis dataKey="name" axisLine={false} tickLine={false} />
          <YAxis axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={TT}
            cursor={{ fill: "rgba(59,130,246,0.07)" }}
            formatter={(v: unknown) => [`${v} min`, "Avg ETA"]}
          />
          <Bar dataKey="avgEta" name="Avg ETA (min)" radius={[4, 4, 0, 0]} fill="#3b82f6" maxBarSize={40} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   ETA HISTOGRAM — for Analytics page
   ══════════════════════════════════════════════════ */
export function EtaHistogramChart({ data }: { data: { label: string; count: number }[] }) {
  const hasData = data.some((d) => d.count > 0);
  if (!hasData) return <ChartEmpty message="Run a prediction to start building the ETA distribution." />;
  return (
    <div className="h-64 w-full" role="img" aria-label="Bar chart of predicted ETA distribution">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={TT} cursor={{ fill: "rgba(227,38,54,0.07)" }} />
          <Bar dataKey="count" name="Predictions" radius={[4, 4, 0, 0]} fill="#3b82f6" maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   GROUP AVG CHART  (generic, analytics page)
   ══════════════════════════════════════════════════ */
export function GroupAvgChart({
  data,
  metric,
  metricLabel,
  color = "#3b82f6",
}: {
  data:        { name: string; count: number; avgEta: number; avgFee: number; riskRate: number }[];
  metric:      "avgEta" | "avgFee";
  metricLabel: string;
  color?:      string;
}) {
  const active = data.filter((d) => d.count > 0);
  if (active.length === 0) return <ChartEmpty message="No predictions recorded for this breakdown yet." />;
  return (
    <div className="h-64 w-full" role="img" aria-label={`${metricLabel} bar chart`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={active} margin={{ top: 8, right: 8, left: -20, bottom: 0 }} barCategoryGap="30%">
          <CartesianGrid vertical={false} />
          <XAxis dataKey="name" axisLine={false} tickLine={false} />
          <YAxis axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={TT}
            cursor={{ fill: "rgba(59,130,246,0.07)" }}
            formatter={(value: unknown) => [
              typeof value === "number" ? `${value} ${metricLabel}` : String(value ?? ""),
              metricLabel,
            ]}
          />
          <Bar dataKey={metric} name={metricLabel} radius={[4, 4, 0, 0]} fill={color} maxBarSize={48} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   TREND CHART  (analytics page — 14-day activity)
   ══════════════════════════════════════════════════ */
export function TrendChart({
  data,
}: {
  data: { date: string; label: string; count: number; avgEta: number; avgFee: number }[];
}) {
  if (!data.some((d) => d.count > 0)) {
    return <ChartEmpty message="Prediction activity will appear here once history exists." />;
  }
  return (
    <div className="h-72 w-full" role="img" aria-label="Prediction activity trend over time">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="gradCount" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}    />
            </linearGradient>
            <linearGradient id="gradEta" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#e32636" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#e32636" stopOpacity={0}   />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={TT} />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "12px" }} />
          <Area
            type="monotone"
            dataKey="count"
            name="Predictions"
            stroke="#3b82f6"
            strokeWidth={2}
            fill="url(#gradCount)"
          />
          <Area
            type="monotone"
            dataKey="avgEta"
            name="Avg ETA (min)"
            stroke="#e32636"
            strokeWidth={2}
            fill="url(#gradEta)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   SLA DONUT — kept for analytics page compatibility
   ══════════════════════════════════════════════════ */
export function SlaDonutChart({ data }: { data: { name: string; value: number }[] }) {
  return <EtaDonutChart data={data} />;
}
