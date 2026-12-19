import { useActiveLoans, useOverdueLoans } from "../features/loans/api";
import { useLowStock } from "../features/stock/api";
import type { NavBadgeKind } from "./navigation";

// Small round counter; hidden when the count is zero or unknown.
function CountBadge({ count, label }: { count: number | undefined; label: string }) {
  if (!count) return null;
  return (
    <span
      aria-label={`${label}: ${count}`}
      className="inline-flex min-w-5 items-center justify-center rounded-full bg-white/10 px-1.5 text-[11px] font-semibold text-white"
    >
      {count}
    </span>
  );
}

// Number of models below their minimum quantity.
function LowStockBadge() {
  const lowStockQuery = useLowStock();
  return <CountBadge count={lowStockQuery.data?.length} label="Liczba alertów" />;
}

// Number of open and partially returned loans.
function ActiveLoansBadge() {
  const activeLoansQuery = useActiveLoans();
  return <CountBadge count={activeLoansQuery.data?.length} label="Liczba aktywnych wypożyczeń" />;
}

// Number of unsettled loans past their due date.
function OverdueLoansBadge() {
  const overdueLoansQuery = useOverdueLoans();
  return <CountBadge count={overdueLoansQuery.data?.length} label="Liczba przeterminowanych wypożyczeń" />;
}

// Counter of the given kind shown in a nav link.
export function NavBadge({ badgeKind }: { badgeKind: NavBadgeKind }) {
  switch (badgeKind) {
    case "lowStock":
      return <LowStockBadge />;
    case "activeLoans":
      return <ActiveLoansBadge />;
    case "overdueLoans":
      return <OverdueLoansBadge />;
  }
}
