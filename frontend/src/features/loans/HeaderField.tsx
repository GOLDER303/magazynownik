import { useId, type ReactNode } from "react";

// One label and value of a document header.
export function HeaderField({ label, children }: { label: string; children: ReactNode }) {
  const labelId = useId();
  return (
    <div>
      <dt id={labelId} className="text-xs text-muted">
        {label}
      </dt>
      <dd aria-labelledby={labelId} className="mt-1 text-sm font-semibold text-ink">
        {children}
      </dd>
    </div>
  );
}
