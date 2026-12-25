"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  History,
  Info,
  LayoutDashboard,
  Menu,
  Timer,
  X,
  Zap,
  ShieldCheck,
  Search,
} from "lucide-react";
import { APP, SLA_CONFIG } from "@/lib/config";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/",          label: "Dashboard",          icon: LayoutDashboard },
  { href: "/predict",   label: "New Prediction",      icon: Timer },
  { href: "/history",   label: "Prediction History",  icon: History },
  { href: "/analytics", label: "Analytics",           icon: BarChart3 },
  { href: "/about",     label: "About the Model",     icon: Info },
];

/** FoodTrack wordmark */
function FoodTrackLogo() {
  return (
    <div className="flex items-center gap-3 select-none">
      {/* Motorcycle icon mark */}
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500 shadow-lg shadow-brand-500/30">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="6"  cy="17" r="3"   stroke="white" strokeWidth="1.8"/>
          <circle cx="18" cy="17" r="3"   stroke="white" strokeWidth="1.8"/>
          <path d="M6 17L9 10h7l2 4" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M9 10l1-3h4" stroke="white" strokeWidth="1.8" strokeLinecap="round"/>
          <path d="M14 10l3 3" stroke="white" strokeWidth="1.8" strokeLinecap="round"/>
        </svg>
      </div>
      <div className="min-w-0">
        <p className="text-[15px] font-bold tracking-tight text-white leading-none">FoodTrack</p>
        <p className="text-[11px] text-surface-600 mt-0.5" style={{ color: "#64748b" }}>Smart Delivery Insights</p>
      </div>
    </div>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="px-5 pt-6 pb-7">
        <FoodTrackLogo />
      </div>

      {/* Nav */}
      <nav aria-label="Primary" className="flex-1 px-3 space-y-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150",
                active
                  ? "bg-brand-500 text-white shadow-md shadow-brand-500/25"
                  : "text-[#94a3b8] hover:bg-surface-700 hover:text-white",
              )}
              style={!active ? { color: "#94a3b8" } : undefined}
            >
              <Icon
                className={cn("h-[17px] w-[17px] shrink-0", active ? "text-white" : "text-[#64748b] group-hover:text-white")}
                aria-hidden="true"
              />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* SLA widget */}
      <div className="mx-3 mb-4 rounded-xl p-4" style={{ background: "#0c1220", border: "1px solid #273244" }}>
        <div className="flex items-center gap-2 mb-2">
          <ShieldCheck className="h-4 w-4 text-brand-500" aria-hidden="true" />
          <span className="text-xs font-semibold text-[#94a3b8] uppercase tracking-wider">SLA Threshold</span>
        </div>
        <p className="text-3xl font-bold text-white leading-none">
          {SLA_CONFIG.thresholdMin}
          <span className="text-sm font-normal text-[#64748b] ml-1">min</span>
        </p>
        <p className="mt-2 text-[11px] leading-relaxed" style={{ color: "#64748b" }}>
          Predictions above this limit may face delivery delay risk.
        </p>
        <Link href="/about" className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-brand-500 hover:text-brand-400">
          Learn more →
        </Link>
      </div>

      {/* Footer */}
      <div className="px-5 pb-5" style={{ borderTop: "1px solid #1e2d45" }}>
        <p className="pt-4 text-[11px] font-medium" style={{ color: "#94a3b8" }}>{APP.fullName}</p>
        <p className="text-[11px]" style={{ color: "#475569" }}>v1.0.0</p>
      </div>
    </div>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Close drawer on route change
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDrawerOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen lg:flex" style={{ background: "#080d18" }}>
      {/* ── Desktop sidebar ── */}
      <aside
        className="sticky top-0 hidden h-screen w-[200px] shrink-0 overflow-y-auto lg:block"
        style={{ background: "#0b1120", borderRight: "1px solid #1e2d45" }}
      >
        <SidebarContent />
      </aside>

      {/* ── Mobile drawer ── */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <button
            className="absolute inset-0"
            style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
            aria-label="Close navigation"
            onClick={() => setDrawerOpen(false)}
          />
          <div
            className="absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto shadow-2xl"
            style={{ background: "#0b1120", borderRight: "1px solid #1e2d45" }}
          >
            <button
              className="absolute right-3 top-4 rounded-md p-1.5 text-[#94a3b8] hover:text-white transition-colors"
              aria-label="Close navigation"
              onClick={() => setDrawerOpen(false)}
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      {/* ── Main area ── */}
      <div className="min-w-0 flex-1 flex flex-col">
        {/* Top navigation */}
        <header
          className="sticky top-0 z-40 flex items-center gap-3 px-4 sm:px-6 py-3"
          style={{ background: "#0c1220", borderBottom: "1px solid #1e2d45" }}
        >
          {/* Mobile menu button */}
          <button
            className="rounded-lg p-2 text-[#94a3b8] hover:bg-surface-700 hover:text-white transition-colors lg:hidden"
            aria-label="Open navigation"
            onClick={() => setDrawerOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Search */}
          <div className="relative flex-1 max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: "#475569" }}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search predictions..."
              aria-label="Search predictions"
              className="w-full rounded-lg py-2 pl-9 pr-3 text-sm text-white placeholder:text-[#475569] transition-colors"
              style={{
                background: "#111827",
                border: "1px solid #273244",
                outline: "none",
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = "#e32636"; }}
              onBlur={(e)  => { e.currentTarget.style.borderColor = "#273244"; }}
            />
          </div>

          <div className="ml-auto flex items-center gap-2">
            {/* Live indicator */}
            <span
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
              style={{ background: "#111827", border: "1px solid #273244", color: "#94a3b8" }}
            >
              <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse-dot" aria-hidden="true" />
              ML Active
            </span>
            {/* Avatar placeholder */}
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ background: "#e32636" }}
              aria-label="User profile"
            >
              <Zap className="h-4 w-4" />
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-7">
          {children}
        </main>

        <footer className="px-4 pb-6 sm:px-6 lg:px-7">
          <p
            className="text-xs pt-4"
            style={{ borderTop: "1px solid #1e2d45", color: "#475569" }}
          >
            {APP.fullName} · University ML project · Fees are indicative rule-based estimates, not ML predictions.
          </p>
        </footer>
      </div>
    </div>
  );
}
