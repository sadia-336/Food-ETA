"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDownWideNarrow,
  ChevronLeft,
  ChevronRight,
  Download,
  History,
  Loader2,
  Search,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { ConfirmDialog, EmptyState, FeeBreakdown, SlaBadge } from "@/components/ui";
import type { FeeBreakdownLine } from "@/lib/ml/fee";
import { formatBDT, formatDateTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { SlaStatus } from "@/lib/config";

interface HistoryRow {
  id:                   number;
  createdAt:            string;
  distanceKm:           number;
  weather:              string;
  trafficLevel:         string;
  timeOfDay:            string;
  vehicleType:          string;
  preparationTimeMin:   number;
  courierExperienceYrs: number;
  predictedEtaMin:      number;
  slaThresholdMin:      number;
  slaStatus:            SlaStatus;
  estimatedFeeBdt:      number;
  feeBreakdown:         FeeBreakdownLine[] | null;
}

type SortKey = "createdAt" | "predictedEtaMin" | "estimatedFeeBdt" | "distanceKm" | "preparationTimeMin";
const PAGE_SIZE = 10;

function SortHeader({
  label, field, align = "left", currentSort, currentOrder, onToggle,
}: {
  label:        string;
  field:        SortKey;
  align?:       "left" | "right";
  currentSort:  SortKey;
  currentOrder: "asc" | "desc";
  onToggle:     (f: SortKey) => void;
}) {
  const active = currentSort === field;
  return (
    <th className={cn("px-4 py-3", align === "right" && "text-right")}>
      <button
        type="button"
        onClick={() => onToggle(field)}
        className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider transition-colors hover:text-white"
        style={{ color: active ? "#e32636" : "#64748b" }}
      >
        {label}
        {active && <span aria-hidden="true">{currentOrder === "desc" ? " ↓" : " ↑"}</span>}
      </button>
    </th>
  );
}

export default function HistoryPage() {
  const [rows,         setRows]         = useState<HistoryRow[]>([]);
  const [total,        setTotal]        = useState(0);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState<string | null>(null);
  const [query,        setQuery]        = useState("");
  const [debouncedQ,   setDebouncedQ]   = useState("");
  const [sla,          setSla]          = useState("ALL");
  const [from,         setFrom]         = useState("");
  const [to,           setTo]           = useState("");
  const [sort,         setSort]         = useState<SortKey>("createdAt");
  const [order,        setOrder]        = useState<"asc" | "desc">("desc");
  const [page,         setPage]         = useState(1);
  const [selected,     setSelected]     = useState<HistoryRow | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing,     setClearing]     = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        limit:  String(PAGE_SIZE),
        offset: String((page - 1) * PAGE_SIZE),
        sort,
        order,
      });
      if (debouncedQ)   params.set("q",    debouncedQ);
      if (sla !== "ALL") params.set("sla",  sla);
      if (from)          params.set("from", from);
      if (to)            params.set("to",   to);
      const res = await fetch(`/api/predictions?${params.toString()}`);
      if (!res.ok) throw new Error("load failed");
      const data = await res.json();
      setRows(data.items ?? []);
      setTotal(data.total ?? 0);
    } catch {
      setError("Could not load prediction history. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, sla, from, to, sort, order, page]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const totalPages    = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtersActive = debouncedQ || sla !== "ALL" || from || to;

  const toggleSort = (key: SortKey) => {
    if (key === sort) setOrder((p) => (p === "desc" ? "asc" : "desc"));
    else { setSort(key); setOrder("desc"); }
  };

  const csvParams = new URLSearchParams();
  if (debouncedQ)    csvParams.set("q",    debouncedQ);
  if (sla !== "ALL") csvParams.set("sla",  sla);
  if (from)          csvParams.set("from", from);
  if (to)            csvParams.set("to",   to);
  const csvHref = `/api/predictions/export?${csvParams.toString()}`;

  const clearHistory = async () => {
    setClearing(true);
    try {
      const res = await fetch("/api/predictions", { method: "DELETE" });
      if (res.ok) { setConfirmClear(false); setPage(1); await load(); }
    } finally {
      setClearing(false);
    }
  };

  const isFilteredEmpty = !loading && rows.length === 0 && Boolean(filtersActive);
  const isEmpty         = !loading && rows.length === 0 && !filtersActive;

  /* ── Input style helper ── */
  const inputStyle: React.CSSProperties = {
    background: "#172033",
    border:     "1px solid #273244",
    color:      "#f1f5f9",
    outline:    "none",
  };

  return (
    <div className="space-y-4">
      {/* ── Toolbar ── */}
      <section
        className="rounded-xl p-4 sm:p-5"
        style={{ background: "#111827", border: "1px solid #273244" }}
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          {/* Search */}
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: "#475569" }}
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder="Search by weather, traffic, vehicle, ID…"
              aria-label="Search prediction history"
              className="w-full rounded-lg py-2.5 pl-9 pr-3 text-sm placeholder:text-[#475569]"
              style={inputStyle}
              onFocus={(e) => { e.currentTarget.style.borderColor = "#e32636"; }}
              onBlur={(e)  => { e.currentTarget.style.borderColor = "#273244"; }}
            />
          </div>

          {/* SLA filter */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium" style={{ color: "#64748b" }}>SLA status</span>
            <select
              value={sla}
              onChange={(e) => { setSla(e.target.value); setPage(1); }}
              aria-label="Filter by SLA status"
              className="rounded-lg px-3 py-2.5 text-sm"
              style={inputStyle}
            >
              <option value="ALL">All statuses</option>
              <option value="ON_TRACK">Delivery On Track</option>
              <option value="SLA_RISK">Delivery Delay Risk</option>
            </select>
          </label>

          {/* Date range */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium" style={{ color: "#64748b" }}>From</span>
            <input
              type="date"
              value={from}
              onChange={(e) => { setFrom(e.target.value); setPage(1); }}
              aria-label="Filter from date"
              className="rounded-lg px-3 py-2.5 text-sm [color-scheme:dark]"
              style={inputStyle}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium" style={{ color: "#64748b" }}>To</span>
            <input
              type="date"
              value={to}
              onChange={(e) => { setTo(e.target.value); setPage(1); }}
              aria-label="Filter to date"
              className="rounded-lg px-3 py-2.5 text-sm [color-scheme:dark]"
              style={inputStyle}
            />
          </label>
        </div>

        {/* Action bar */}
        <div
          className="mt-4 flex flex-wrap items-center gap-2 pt-4"
          style={{ borderTop: "1px solid #1e2d45" }}
        >
          <p className="text-xs" style={{ color: "#475569" }} aria-live="polite">
            {loading ? "Loading…" : `${total.toLocaleString()} prediction${total === 1 ? "" : "s"}`}
          </p>
          <div className="ml-auto flex gap-2">
            <a
              href={csvHref}
              aria-disabled={total === 0}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-white transition-colors",
                total === 0 && "pointer-events-none opacity-40",
              )}
              style={{ background: "#172033", border: "1px solid #273244" }}
              onMouseEnter={(e) => { if (total > 0) e.currentTarget.style.borderColor = "#e32636"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#273244"; }}
            >
              <Download className="h-4 w-4" aria-hidden="true" /> Export CSV
            </a>
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={total === 0}
              className="inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors disabled:opacity-40"
              style={{
                background: "rgba(227,38,54,0.08)",
                border:     "1px solid rgba(227,38,54,0.3)",
                color:      "#fca5a5",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(227,38,54,0.15)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(227,38,54,0.08)"; }}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Clear history
            </button>
          </div>
        </div>
      </section>

      {/* ── Table ── */}
      <section
        className="overflow-hidden rounded-xl"
        style={{ background: "#111827", border: "1px solid #273244" }}
      >
        {error ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm" style={{ color: "#fca5a5" }}>
            <TriangleAlert className="h-4 w-4" aria-hidden="true" /> {error}
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm" style={{ color: "#64748b" }}>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading history…
          </div>
        ) : isEmpty ? (
          <EmptyState
            icon={History}
            title="No predictions yet"
            description="Predictions you make will be saved here automatically. No personal data is collected."
            action={
              <Link
                href="/predict"
                className="rounded-lg px-4 py-2.5 text-sm font-semibold text-white"
                style={{ background: "#e32636" }}
              >
                Make a prediction
              </Link>
            }
          />
        ) : isFilteredEmpty ? (
          <EmptyState
            icon={Search}
            title="No matches"
            description="No predictions match the current filters. Try broadening the date range or clearing a filter."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <caption className="sr-only">Prediction history</caption>
                <thead>
                  <tr style={{ borderBottom: "1px solid #273244" }}>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "#64748b" }}>ID</th>
                    <SortHeader label="Time"          field="createdAt"          currentSort={sort} currentOrder={order} onToggle={toggleSort} />
                    <SortHeader label="Distance"      field="distanceKm"         currentSort={sort} currentOrder={order} onToggle={toggleSort} />
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "#64748b" }}>Traffic</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "#64748b" }}>Weather</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "#64748b" }}>Vehicle</th>
                    <SortHeader label="Prep"          field="preparationTimeMin" currentSort={sort} currentOrder={order} onToggle={toggleSort} />
                    <SortHeader label="Predicted ETA" field="predictedEtaMin"    currentSort={sort} currentOrder={order} onToggle={toggleSort} />
                    <SortHeader label="Fee"           field="estimatedFeeBdt"    align="right" currentSort={sort} currentOrder={order} onToggle={toggleSort} />
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: "#64748b" }}>SLA</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => (
                    <tr
                      key={row.id}
                      onClick={() => setSelected(row)}
                      className="cursor-pointer transition-colors hover:bg-[#172033]"
                      style={{ borderBottom: idx < rows.length - 1 ? "1px solid #1e2d45" : "none" }}
                    >
                      <td className="px-4 py-3.5 font-semibold text-white">#{row.id}</td>
                      <td className="px-4 py-3.5 text-xs" style={{ color: "#64748b" }}>{formatDateTime(row.createdAt)}</td>
                      <td className="px-4 py-3.5 text-sm text-white">{row.distanceKm} km</td>
                      <td className="px-4 py-3.5 text-sm" style={{ color: "#94a3b8" }}>{row.trafficLevel}</td>
                      <td className="px-4 py-3.5 text-sm" style={{ color: "#94a3b8" }}>{row.weather}</td>
                      <td className="px-4 py-3.5 text-sm" style={{ color: "#94a3b8" }}>{row.vehicleType}</td>
                      <td className="px-4 py-3.5 text-sm" style={{ color: "#94a3b8" }}>{row.preparationTimeMin} min</td>
                      <td className="px-4 py-3.5 text-sm font-semibold text-white">{Math.round(row.predictedEtaMin)} min</td>
                      <td className="px-4 py-3.5 text-right text-sm" style={{ color: "#94a3b8" }}>{formatBDT(row.estimatedFeeBdt)}</td>
                      <td className="px-4 py-3.5 text-right"><SlaBadge status={row.slaStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div
              className="flex items-center justify-between gap-3 px-5 py-3.5"
              style={{ borderTop: "1px solid #273244" }}
            >
              <p className="text-xs" style={{ color: "#475569" }}>
                Page {page} of {totalPages} · {total} total
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-white disabled:opacity-40 transition-colors"
                  style={{ background: "#172033", border: "1px solid #273244" }}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-white disabled:opacity-40 transition-colors"
                  style={{ background: "#172033", border: "1px solid #273244" }}
                >
                  Next <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <p className="flex items-center gap-2 text-xs" style={{ color: "#475569" }}>
        <ArrowDownWideNarrow className="h-3.5 w-3.5" aria-hidden="true" />
        Click a column header to sort. Click a row to see the full input summary and fee breakdown.
      </p>

      {/* ── Detail modal ── */}
      {selected && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label={`Prediction #${selected.id} details`}
        >
          <button
            className="absolute inset-0"
            style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(4px)" }}
            aria-label="Close details"
            onClick={() => setSelected(null)}
          />
          <div
            className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl p-6 shadow-2xl animate-rise"
            style={{ background: "#111827", border: "1px solid #273244" }}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">Prediction #{selected.id}</h2>
                <p className="mt-0.5 text-xs" style={{ color: "#64748b" }}>{formatDateTime(selected.createdAt)}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-md p-1.5 transition-colors"
                style={{ color: "#64748b" }}
                onMouseEnter={(e) => { e.currentTarget.style.color = "#f1f5f9"; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = "#64748b"; }}
                aria-label="Close details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* ETA */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <p className="text-3xl font-bold tracking-tight text-white">
                {Math.round(selected.predictedEtaMin)}
                <span className="ml-1.5 text-sm font-normal" style={{ color: "#64748b" }}>minutes</span>
              </p>
              <SlaBadge status={selected.slaStatus} />
            </div>

            {/* Inputs */}
            <dl
              className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 pt-5"
              style={{ borderTop: "1px solid #273244" }}
            >
              {[
                { label: "Distance",           value: `${selected.distanceKm} km` },
                { label: "Traffic",            value: selected.trafficLevel },
                { label: "Weather",            value: selected.weather },
                { label: "Time of day",        value: selected.timeOfDay },
                { label: "Vehicle",            value: selected.vehicleType },
                { label: "Preparation",        value: `${selected.preparationTimeMin} min` },
                { label: "Courier experience", value: `${selected.courierExperienceYrs} yrs` },
                { label: "SLA threshold",      value: `${selected.slaThresholdMin} min` },
              ].map((item) => (
                <div key={item.label}>
                  <dt className="text-[11px]" style={{ color: "#475569" }}>{item.label}</dt>
                  <dd className="text-sm font-medium text-white">{item.value}</dd>
                </div>
              ))}
            </dl>

            {/* Fee */}
            {selected.feeBreakdown && (
              <div className="mt-5 pt-5" style={{ borderTop: "1px solid #273244" }}>
                <FeeBreakdown breakdown={selected.feeBreakdown} total={selected.estimatedFeeBdt} />
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmClear}
        title="Clear all prediction history?"
        description="This permanently deletes every saved prediction. Analytics, charts and the dashboard will return to their empty states. This cannot be undone."
        confirmLabel="Delete all predictions"
        busy={clearing}
        onConfirm={clearHistory}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
