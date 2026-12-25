"use client";

import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Inbox, Loader2, type LucideIcon } from "lucide-react";
import { SLA_LABELS, type SlaStatus } from "@/lib/config";
import { cn, formatBDT } from "@/lib/utils";

/* ══════════════════════════════════════════════════
   DESIGN TOKENS (inline style values)
   ══════════════════════════════════════════════════ */
export const T = {
  bg: {
    main:    "#080d18",
    sidebar: "#0b1120",
    card:    "#111827",
    raised:  "#172033",
    hover:   "#1e2d45",
  },
  border:  "#273244",
  brand:   "#e32636",
  brandHover: "#c91f30",
  text: {
    primary:   "#f1f5f9",
    secondary: "#94a3b8",
    muted:     "#64748b",
  },
  success: "#10b981",
  successBg: "rgba(16,185,129,0.12)",
  warning: "#f59e0b",
  warningBg: "rgba(245,158,11,0.12)",
  blue:    "#3b82f6",
  blueBg:  "rgba(59,130,246,0.12)",
} as const;

/* ══════════════════════════════════════════════════
   STAT CARD  (matches screenshot KPI cards)
   ══════════════════════════════════════════════════ */
export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  iconColor = T.brand,
  iconBg   = "rgba(227,38,54,0.12)",
}: {
  icon:      LucideIcon;
  label:     string;
  value:     string;
  hint?:     string;
  iconColor?: string;
  iconBg?:   string;
}) {
  return (
    <div
      className="relative rounded-xl p-5 transition-all hover:border-[#3a4a62]"
      style={{
        background:   T.bg.card,
        border:       `1px solid ${T.border}`,
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium" style={{ color: T.text.secondary }}>{label}</p>
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
          style={{ background: iconBg, color: iconColor }}
        >
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" style={{ color: iconColor }} />
        </span>
      </div>
      <p
        className="mt-2 text-[28px] font-bold leading-none tracking-tight"
        style={{ color: T.text.primary }}
      >
        {value}
      </p>
      {hint && (
        <p className="mt-1.5 text-xs" style={{ color: T.text.muted }}>{hint}</p>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════
   EMPTY STATE
   ══════════════════════════════════════════════════ */
export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
}: {
  icon?:        LucideIcon;
  title:        string;
  description:  string;
  action?:      ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div
        className="flex h-12 w-12 items-center justify-center rounded-full"
        style={{ background: T.bg.raised, border: `1px solid ${T.border}` }}
      >
        <Icon className="h-5 w-5" style={{ color: T.text.muted }} aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-sm font-semibold" style={{ color: T.text.primary }}>{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-relaxed" style={{ color: T.text.secondary }}>{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ══════════════════════════════════════════════════
   SLA BADGE
   ══════════════════════════════════════════════════ */
export function SlaBadge({ status, className }: { status: SlaStatus; className?: string }) {
  const risk = status === "SLA_RISK";
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", className)}
      style={risk
        ? { background: T.warningBg, color: T.warning, border: `1px solid rgba(245,158,11,0.3)` }
        : { background: T.successBg, color: T.success, border: `1px solid rgba(16,185,129,0.3)` }
      }
    >
      {risk
        ? <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        : <CheckCircle2  className="h-3.5 w-3.5" aria-hidden="true" />
      }
      {SLA_LABELS[status]}
    </span>
  );
}

/* ══════════════════════════════════════════════════
   SEGMENTED CONTROL  (prediction form options)
   ══════════════════════════════════════════════════ */
export function SegmentedControl({
  label,
  description,
  options,
  value,
  onChange,
  error,
  name,
}: {
  label:        string;
  description?: string;
  options:      readonly { value: string; label: string; description?: string }[];
  value:        string;
  onChange:     (v: string) => void;
  error?:       string;
  name:         string;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium" id={`${name}-legend`} style={{ color: T.text.primary }}>
        {label}
      </legend>
      {description && <p className="text-xs" style={{ color: T.text.muted }}>{description}</p>}
      <div
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5"
        role="radiogroup"
        aria-labelledby={`${name}-legend`}
      >
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={selected}
              name={name}
              onClick={() => onChange(opt.value)}
              className="rounded-lg px-3 py-2.5 text-left transition-all"
              style={selected
                ? { background: "rgba(227,38,54,0.12)", border: `1px solid #e32636`, color: T.text.primary }
                : { background: T.bg.raised, border: `1px solid ${T.border}`, color: T.text.secondary }
              }
            >
              <span className="block text-sm font-medium">{opt.label}</span>
              {opt.description && (
                <span
                  className="mt-0.5 block text-[11px] leading-tight"
                  style={{ color: selected ? "#f04050" : T.text.muted }}
                >
                  {opt.description}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs" style={{ color: "#f87171" }} role="alert">{error}</p>}
    </fieldset>
  );
}

/* ══════════════════════════════════════════════════
   NUMBER FIELD
   ══════════════════════════════════════════════════ */
export function NumberField({
  id,
  label,
  description,
  value,
  onChange,
  error,
  min,
  max,
  step = 1,
  unit,
  placeholder,
}: {
  id:           string;
  label:        string;
  description?: string;
  value:        string;
  onChange:     (v: string) => void;
  error?:       string;
  min?:         number;
  max?:         number;
  step?:        number;
  unit?:        string;
  placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium" style={{ color: T.text.primary }}>
        {label}
      </label>
      {description && <p className="text-xs" style={{ color: T.text.muted }}>{description}</p>}
      <div className="relative">
        <input
          id={id}
          name={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={value}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg px-3.5 py-2.5 pr-12 text-sm text-white placeholder:text-[#475569] transition-colors"
          style={{
            background:   T.bg.raised,
            border:       `1px solid ${error ? "#ef4444" : T.border}`,
            outline:      "none",
          }}
          onFocus={(e) => { e.currentTarget.style.borderColor = "#e32636"; }}
          onBlur={(e)  => { e.currentTarget.style.borderColor = error ? "#ef4444" : T.border; }}
        />
        {unit && (
          <span
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium"
            style={{ color: T.text.muted }}
          >
            {unit}
          </span>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} className="text-xs" style={{ color: "#f87171" }} role="alert">{error}</p>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════
   FEE BREAKDOWN
   ══════════════════════════════════════════════════ */
export function FeeBreakdown({
  breakdown,
  total,
  compact = false,
}: {
  breakdown: { key: string; label: string; amount: number; applied: boolean; detail: string }[];
  total:     number;
  compact?:  boolean;
}) {
  return (
    <div>
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider" style={{ color: T.text.muted }}>
        Indicative Rule-Based Fee
      </p>
      <dl className={cn("space-y-2.5", compact && "text-[13px]")}>
        {breakdown.map((line) => (
          <div key={line.key} className="flex items-baseline justify-between gap-3">
            <dt className="min-w-0">
              <span
                className="block truncate text-sm"
                style={{ color: line.applied ? T.text.primary : T.text.muted }}
              >
                {line.label}
              </span>
              {!compact && (
                <span className="block text-xs" style={{ color: T.text.muted }}>{line.detail}</span>
              )}
            </dt>
            <dd
              className={cn("shrink-0 font-semibold tabular-nums text-sm", !line.applied && "line-through")}
              style={{ color: line.applied ? T.text.primary : T.text.muted }}
            >
              {line.applied ? formatBDT(line.amount) : "—"}
            </dd>
          </div>
        ))}
      </dl>
      <div
        className="mt-3 flex items-baseline justify-between pt-3"
        style={{ borderTop: `1px solid ${T.border}` }}
      >
        <span className="text-sm font-semibold" style={{ color: T.text.primary }}>Estimated fee</span>
        <span className="text-lg font-bold tracking-tight" style={{ color: T.text.primary }}>{formatBDT(total)}</span>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed" style={{ color: T.text.muted }}>
        Computed from transparent business rules — not by the ML model.
      </p>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   CONFIRM DIALOG
   ══════════════════════════════════════════════════ */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
  busy = false,
}: {
  open:         boolean;
  title:        string;
  description:  string;
  confirmLabel: string;
  onConfirm:    () => void;
  onCancel:     () => void;
  busy?:        boolean;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      <button
        className="absolute inset-0"
        style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
        aria-label="Cancel"
        onClick={onCancel}
      />
      <div
        className="relative w-full max-w-md rounded-xl p-6 shadow-2xl animate-rise"
        style={{ background: T.bg.card, border: `1px solid ${T.border}` }}
      >
        <h2 id="confirm-title" className="text-base font-semibold" style={{ color: T.text.primary }}>{title}</h2>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: T.text.secondary }}>{description}</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-50"
            style={{ background: T.bg.raised, border: `1px solid ${T.border}`, color: T.text.primary }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-50"
            style={{ background: T.brand }}
            onMouseEnter={(e) => { e.currentTarget.style.background = T.brandHover; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = T.brand; }}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   SECTION CARD  (generic container)
   ══════════════════════════════════════════════════ */
export function SectionCard({
  children,
  className,
  style,
}: {
  children:  ReactNode;
  className?: string;
  style?:     React.CSSProperties;
}) {
  return (
    <div
      className={cn("rounded-xl", className)}
      style={{ background: T.bg.card, border: `1px solid ${T.border}`, ...style }}
    >
      {children}
    </div>
  );
}
