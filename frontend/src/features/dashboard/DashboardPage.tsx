import { Plus, Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { PageHeader } from "../../ui/PageHeader";
import { StatCard } from "../../ui/StatCard";
import { useOperations } from "../history/api";
import { useActiveLoans, useOverdueLoans, type OverdueLoan } from "../loans/api";
import { getLoanNumber } from "../loans/loanList";
import { getDaysOverdueLabel, getLocalIsoDate } from "../shared/dateFormat";
import { formatQuantity } from "../shared/numberFormat";
import { useLowStock } from "../stock/api";

const LIST_SIZE = 5;
const LINK_CLASS = "text-sm font-semibold text-accent hover:underline";

// Card with a title, a link to the full list and the given rows.
function ListCard({ title, allPath, children }: { title: string; allPath: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="rounded-xl border border-line bg-white">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        <Link to={allPath} className={LINK_CLASS}>
          Zobacz wszystkie
        </Link>
      </div>
      {children}
    </section>
  );
}

// Warehouseman home: today's counts, the worst overdue loans and low stock models, quick actions.
export function DashboardPage() {
  const activeLoansQuery = useActiveLoans();
  const overdueLoansQuery = useOverdueLoans();
  const lowStockQuery = useLowStock();
  const todayIsoDate = getLocalIsoDate(new Date());
  const issuedTodayQuery = useOperations({ from: todayIsoDate, to: todayIsoDate, type: "issue" });

  const overdueLoans = overdueLoansQuery.data ?? [];
  const lowStockRows = [...(lowStockQuery.data ?? [])].sort((leftRow, rightRow) => rightRow.qtyMissing - leftRow.qtyMissing);
  const issuedTodayCount = issuedTodayQuery.data ? new Set(issuedTodayQuery.data.map((operation) => operation.loanId)).size : undefined;

  return (
    <>
      <PageHeader title="Przegląd dnia" description="Najważniejsze liczby i sprawy do załatwienia w magazynie." />
      <div className="mb-5 grid grid-cols-4 gap-4">
        <StatCard label="Aktywne wypożyczenia" value={activeLoansQuery.data?.length ?? "…"} />
        <StatCard label="Przeterminowane" value={overdueLoansQuery.data?.length ?? "…"} isHighlighted={overdueLoans.length > 0} />
        <StatCard label="Poniżej stanu min." value={lowStockQuery.data?.length ?? "…"} isHighlighted={lowStockRows.length > 0} />
        <StatCard label="Wydane dziś (dokumenty)" value={issuedTodayCount ?? "…"} hint="Liczba wypożyczeń wystawionych dziś, nie sztuk sprzętu" />
      </div>
      <div className="grid grid-cols-2 gap-5">
        <ListCard title="Najbardziej przeterminowane" allPath="/loans/overdue">
          {overdueLoans.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted">Brak przeterminowanych wypożyczeń</p>
          ) : (
            <ul>
              {overdueLoans.slice(0, LIST_SIZE).map((overdueLoan: OverdueLoan) => (
                <li key={overdueLoan.loanId} className="flex items-center justify-between border-b border-line px-4 py-3 text-sm last:border-b-0">
                  <Link to={`/loans/${overdueLoan.loanId}`} className="font-semibold text-ink hover:text-accent">
                    {getLoanNumber({ id: overdueLoan.loanId, issuedAt: overdueLoan.issuedAt })} · {overdueLoan.borrowerFirstName} {overdueLoan.borrowerLastName}
                  </Link>
                  <span className="font-semibold text-danger">{getDaysOverdueLabel(overdueLoan.daysOverdue)}</span>
                </li>
              ))}
            </ul>
          )}
        </ListCard>
        <ListCard title="Niski stan" allPath="/warehouse/alerts">
          {lowStockRows.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted">Wszystkie modele powyżej stanu minimalnego</p>
          ) : (
            <ul>
              {lowStockRows.slice(0, LIST_SIZE).map((lowStockRow) => (
                <li key={lowStockRow.itemModelId} className="flex items-center justify-between border-b border-line px-4 py-3 text-sm last:border-b-0">
                  <Link to="/warehouse/alerts" className="font-semibold text-ink hover:text-accent">
                    {lowStockRow.modelName}
                  </Link>
                  <span className="text-muted">
                    dostępne {formatQuantity(lowStockRow.qtyAvailable)} / min. {formatQuantity(lowStockRow.minQuantity)} {lowStockRow.unitSymbol}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </ListCard>
      </div>
      <section aria-label="Szybkie akcje" className="mt-5 flex gap-3">
        <Link to="/loans/new" className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover">
          <Plus aria-hidden="true" className="size-4" />
          Nowe wypożyczenie
        </Link>
        <Link to="/loans/return" className="inline-flex items-center gap-2 rounded-lg border border-field-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-page">
          <Undo2 aria-hidden="true" className="size-4" />
          Rejestracja zwrotu
        </Link>
      </section>
    </>
  );
}
