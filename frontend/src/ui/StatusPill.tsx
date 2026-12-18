import type { ReactNode } from "react";

export type StatusTone = "success" | "warning" | "danger" | "neutral" | "info";

const TONE_CLASSES: Record<StatusTone, string> = {
  success: "bg-[#e7f6ec] text-[#1e7b3c]",
  warning: "bg-[#fff1e5] text-[#b5520a]",
  danger: "bg-[#fdeaea] text-danger",
  neutral: "bg-[#eef1f4] text-ink-soft",
  info: "bg-[#e8f0fd] text-[#1f5fbf]",
};

export function StatusPill({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${TONE_CLASSES[tone]}`}>
      {children}
    </span>
  );
}
