import { StatusPill, type StatusTone } from "../../ui/StatusPill";
import type { StockStatus } from "./stockList";

const STOCK_STATUS_PILLS: Record<StockStatus, { label: string; tone: StatusTone }> = {
  available: { label: "Dostępny", tone: "success" },
  onLoan: { label: "Wypożyczony", tone: "warning" },
  lowStock: { label: "Stan minimalny", tone: "danger" },
  outOfStock: { label: "Brak na stanie", tone: "danger" },
  withdrawn: { label: "Wycofany", tone: "neutral" },
};

export function StockStatusPill({ stockStatus }: { stockStatus: StockStatus }) {
  const statusPill = STOCK_STATUS_PILLS[stockStatus];
  return <StatusPill tone={statusPill.tone}>{statusPill.label}</StatusPill>;
}
