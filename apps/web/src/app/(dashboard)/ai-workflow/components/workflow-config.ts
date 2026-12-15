import {
  BarChart3,
  Globe2,
  GitBranch,
  FileText,
  TrendingUp,
  Wrench,
  PlayCircle,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  type LucideIcon,
} from "lucide-react";
import type { AiWorkflowType } from "@polityra-atlas/api-client";

export const WORKFLOW_TYPES: {
  value: AiWorkflowType;
  label: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    value: "fiscal-explanation",
    label: "Fiscal evidence explanation",
    description:
      "Explain Finland's Eurostat fiscal data and a deterministic scenario, with citations",
    icon: BarChart3,
  },
  {
    value: "source-summary",
    label: "Source summary",
    description: "Summarise a source text you paste in, citing its numbered passages",
    icon: FileText,
  },
];

/** Analyses created before the evidence-grounded redesign; shown read-only. */
const LEGACY_TYPES: Record<string, { label: string; icon: LucideIcon }> = {
  "economic-analysis": { label: "Legacy: economic analysis", icon: BarChart3 },
  "geopolitical-assessment": { label: "Legacy: geopolitical assessment", icon: Globe2 },
  "scenario-generation": { label: "Legacy: scenario generation", icon: GitBranch },
  "text-summary": { label: "Legacy: text summary", icon: FileText },
  forecast: { label: "Legacy: forecast", icon: TrendingUp },
  custom: { label: "Legacy: custom", icon: Wrench },
};

export const TYPE_CONFIG: Record<string, { label: string; icon: LucideIcon }> = {
  ...LEGACY_TYPES,
  ...Object.fromEntries(WORKFLOW_TYPES.map((t) => [t.value, { label: t.label, icon: t.icon }])),
};

export const STATUS_CONFIG: Record<
  string,
  { label: string; color: string; icon: LucideIcon; spin?: boolean }
> = {
  pending: {
    label: "Pending",
    color: "border-[#E1E8E4] bg-neutral-100 text-neutral-700",
    icon: PlayCircle,
  },
  running: {
    label: "Running",
    color: "border-[#176B67]/20 bg-neutral-100 text-neutral-950",
    icon: Loader2,
    spin: true,
  },
  completed: {
    label: "Completed",
    color: "border-[#D4E5DC] bg-[#E7F0EC] text-[#34866B]",
    icon: CheckCircle2,
  },
  failed: {
    label: "Failed",
    color: "border-[#EBCFCF] bg-[#F8EAEA] text-[#B95353]",
    icon: XCircle,
  },
  cancelled: {
    label: "Cancelled",
    color: "border-[#EBD9B8] bg-[#F8F0E2] text-[#A9782F]",
    icon: AlertTriangle,
  },
};

export const STATUS_KEYS = ["pending", "running", "completed", "failed", "cancelled"] as const;

/** Shared form-control and surface classes */
export const inputClass =
  "w-full rounded-xl border border-[#E1E8E4] bg-[#F8F9F6] px-3 py-2.5 text-sm text-[#172B32] outline-none transition placeholder:text-[#A2B2AA] hover:border-[#CAD6D0] focus:border-[#176B67] focus:bg-white focus:ring-2 focus:ring-[#176B67]/15";
export const panelClass =
  "rounded-3xl border border-[#E1E8E4] bg-white shadow-[0_1px_2px_rgb(23_43_50/0.035),0_8px_24px_-16px_rgb(23_43_50/0.12)]";
export const labelClass = "mb-1.5 block text-sm font-medium text-neutral-700";
