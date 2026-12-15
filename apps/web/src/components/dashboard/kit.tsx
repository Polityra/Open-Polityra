/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import type { ElementType, ReactNode } from "react";
import { Loader2, AlertTriangle, Info } from "lucide-react";

/* ── Shared design system ──
 * Mirrors the public landing page theme (Polityra Atlas):
 * ivory canvas, ink typography, teal brand, amber accent, soft tinted chips.
 */

export const panel =
  "rounded-3xl border border-[#E1E8E4] bg-white shadow-[0_1px_2px_rgb(23_43_50/0.035),0_8px_24px_-16px_rgb(23_43_50/0.12)]";

export const sectionTitle =
  "font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#82918A]";

export const inputClass =
  "w-full rounded-2xl border border-[#E1E8E4] bg-[#F8F9F6] px-3.5 py-2.5 text-sm text-[#172B32] outline-none transition-colors placeholder:text-[#A2B2AA] hover:border-[#CAD6D0] focus:border-[#176B67] focus:bg-white focus:ring-2 focus:ring-[#176B67]/15";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full border border-transparent bg-[#176B67] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#125A56] disabled:cursor-not-allowed disabled:opacity-50";

export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-full border border-[#E1E8E4] bg-white px-4 py-1.5 text-sm font-medium text-[#435A58] transition-colors hover:border-[#B8CEC7] hover:bg-[#F5F6F2] hover:text-[#172B32] disabled:cursor-not-allowed disabled:opacity-40";

export const chip = (active: boolean) =>
  `inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
    active
      ? "border-[#176B67] bg-[#176B67] text-white"
      : "border-[#E1E8E4] bg-white text-[#647471] hover:border-[#B8CEC7] hover:text-[#172B32]"
  }`;

export const th =
  "px-6 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#82918A]";

/* ── Badges ── */

const TONES = {
  success: "border-[#D4E5DC] bg-[#E7F0EC] text-[#34866B]",
  warning: "border-[#EBD9B8] bg-[#F8F0E2] text-[#A9782F]",
  danger: "border-[#EBCFCF] bg-[#F8EAEA] text-[#B95353]",
  info: "border-[#D4E5DC] bg-[#E7F0EC] text-[#176B67]",
  neutral: "border-[#E1E8E4] bg-[#F5F6F2] text-[#647471]",
} as const;

export type Tone = keyof typeof TONES;

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

/* ── Layout pieces ── */

export function PageHeader({
  title,
  accent,
  description,
  action,
}: {
  title: string;
  accent: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5 border-b border-[#E1E8E4] pb-7 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#82918A]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#176B67]" />
          POLITYRA ATLAS <span className="text-[#A2B2AA]">/</span> RESEARCH WORKSPACE
        </div>

        <h1 className="font-display text-3xl font-semibold leading-[1.05] tracking-[-0.035em] text-[#172B32] sm:text-[2.6rem]">
          {title} <span className="text-[#176B67]">{accent}</span>
        </h1>

        <p className="mt-3 max-w-2xl text-[15px] leading-7 text-[#647471]">{description}</p>
      </div>

      {action}
    </div>
  );
}

/* ── Statistics ── */

export function StatCard({
  label,
  value,
  icon: Icon,
  sub,
}: {
  label: string;
  value: string | number;
  icon: ElementType;
  sub?: string;
}) {
  return (
    <div
      className={`${panel} p-6 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_40px_-20px_rgb(23_43_50/0.18)]`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E7F0EC] text-[#176B67]">
          <Icon className="h-5 w-5" strokeWidth={1.7} />
        </span>

        <span className={sectionTitle}>{label}</span>
      </div>

      <p className="mt-5 font-display text-3xl font-semibold tracking-[-0.03em] text-[#172B32]">
        {value}
      </p>

      {sub && <p className="mt-1.5 text-xs leading-5 text-[#647471]">{sub}</p>}
    </div>
  );
}

/* ── Empty state ── */

export function EmptyState({
  icon: Icon,
  title,
  text,
}: {
  icon: ElementType;
  title: string;
  text?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E7F0EC] text-[#176B67]">
        <Icon className="h-5 w-5" strokeWidth={1.5} />
      </span>

      <p className="mt-4 text-sm font-semibold text-[#172B32]">{title}</p>

      {text && (
        <p className="mt-1.5 max-w-md text-xs leading-6 text-[#647471]">{text}</p>
      )}
    </div>
  );
}

/* ── Loading state ── */

export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center py-14">
      <Loader2 className="h-6 w-6 animate-spin text-[#176B67]" strokeWidth={1.5} />

      <span className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em] text-[#82918A]">
        {label}
      </span>
    </div>
  );
}

/* ── Error message ── */

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-2xl border border-[#EBCFCF] bg-[#F8EAEA] px-4 py-3 text-sm text-[#8F3F3F]"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B95353]" />

      <div>{children}</div>
    </div>
  );
}

/* ── Information message ── */

export function InfoNote({
  children,
  tone = "info",
}: {
  children: ReactNode;
  tone?: "info" | "warning";
}) {
  const cls =
    tone === "warning"
      ? "border-[#EBD9B8] bg-[#F8F0E2] text-[#79562D]"
      : "border-[#D4E5DC] bg-[#E7F0EC] text-[#435A58]";

  const iconCls = tone === "warning" ? "text-[#A9782F]" : "text-[#176B67]";

  return (
    <div
      className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs leading-6 ${cls}`}
    >
      <Info className={`mt-0.5 h-4 w-4 shrink-0 ${iconCls}`} />

      <div>{children}</div>
    </div>
  );
}

/* ── Data helpers ── */

export function pick<T>(res: unknown, key: string): T[] {
  const r = res as any;
  const v = r?.[key] ?? r?.data?.[key];

  return Array.isArray(v) ? (v as T[]) : [];
}

export function pickTotal(res: unknown, fallback: number): number {
  const r = res as any;
  const t = r?.meta?.total ?? r?.data?.meta?.total;

  return typeof t === "number" ? t : fallback;
}

export function fmtDate(d?: string | null) {
  if (!d) return "—";

  const t = new Date(d);

  return Number.isNaN(t.getTime()) ? "—" : t.toLocaleDateString();
}

export function timeAgo(d?: string | null) {
  if (!d) return "";

  const ms = Date.now() - new Date(d).getTime();

  if (Number.isNaN(ms)) return "";

  const m = Math.max(0, Math.floor(ms / 60000));

  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;

  const h = Math.floor(m / 60);

  if (h < 24) return `${h} h ago`;

  return `${Math.floor(h / 24)} d ago`;
}
