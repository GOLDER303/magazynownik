import { useLowStock } from "../features/stock/api";
import type { NavBadgeKind } from "./navigation";

// Small round counter; hidden when the count is zero or unknown.
function CountBadge({ count }: { count: number | undefined }) {
  if (!count) return null;
  return (
    <span
      aria-label={`Liczba alertów: ${count}`}
      className="inline-flex min-w-5 items-center justify-center rounded-full bg-white/10 px-1.5 text-[11px] font-semibold text-white"
    >
      {count}
    </span>
  );
}

// Number of models below their minimum quantity.
function LowStockBadge() {
  const lowStockQuery = useLowStock();
  return <CountBadge count={lowStockQuery.data?.length} />;
}

// Counter of the given kind shown in a nav link.
export function NavBadge({ badgeKind }: { badgeKind: NavBadgeKind }) {
  switch (badgeKind) {
    case "lowStock":
      return <LowStockBadge />;
  }
}
