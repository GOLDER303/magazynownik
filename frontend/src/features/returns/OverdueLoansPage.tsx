import { Undo2 } from "lucide-react";
import { Link } from "react-router";
import { describeError } from "../../api/errors";
import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { ErrorState } from "../../ui/ErrorState";
import { PageHeader } from "../../ui/PageHeader";
import { Spinner } from "../../ui/Spinner";
import { formatDate } from "../shared/dateFormat";
import { useOverdueLoans, type OverdueLoan } from "../loans/api";
import { getLoanNumber } from "../loans/loanList";

const RETURN_LINK_CLASS =
  "inline-flex items-center gap-2 rounded-lg border border-field-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-page";

// Document number of an overdue loan row.
function getOverdueLoanNumber(overdueLoan: OverdueLoan): string {
  return getLoanNumber({ id: overdueLoan.loanId, issuedAt: overdueLoan.issuedAt });
}

const overdueColumns: DataTableColumn<OverdueLoan>[] = [
  {
    key: "number",
    header: "Dokument",
    render: (overdueLoan) => (
      <Link to={`/loans/${overdueLoan.loanId}`} className="font-mono text-[13px] font-semibold text-ink hover:text-accent">
        {getOverdueLoanNumber(overdueLoan)}
      </Link>
    ),
    getSortValue: (overdueLoan) => overdueLoan.loanId,
  },
  {
    key: "borrower",
    header: "Pracownik",
    render: (overdueLoan) => <span className="font-semibold">{`${overdueLoan.borrowerFirstName} ${overdueLoan.borrowerLastName}`}</span>,
    getSortValue: (overdueLoan) => `${overdueLoan.borrowerLastName} ${overdueLoan.borrowerFirstName}`,
  },
  { key: "contact", header: "Kontakt", render: (overdueLoan) => overdueLoan.borrowerContact ?? "—" },
  { key: "dueDate", header: "Termin", render: (overdueLoan) => formatDate(overdueLoan.dueDate), getSortValue: (overdueLoan) => overdueLoan.dueDate },
  {
    key: "daysOverdue",
    header: "Dni po terminie",
    render: (overdueLoan) => (
      <span className="font-semibold text-danger">
        {overdueLoan.daysOverdue} {overdueLoan.daysOverdue === 1 ? "dzień" : "dni"}
      </span>
    ),
    getSortValue: (overdueLoan) => overdueLoan.daysOverdue,
  },
  { key: "openLines", header: "Otwarte pozycje", render: (overdueLoan) => overdueLoan.openLines, getSortValue: (overdueLoan) => overdueLoan.openLines },
  {
    key: "actions",
    header: "",
    render: (overdueLoan) => (
      <Link to={`/loans/return?loanId=${overdueLoan.loanId}`} className={RETURN_LINK_CLASS}>
        <Undo2 aria-hidden="true" className="size-3.5" />
        Przyjmij zwrot
      </Link>
    ),
  },
];

// Unsettled loans past their due date at /loans/overdue, each linking to the return page.
export function OverdueLoansPage() {
  const overdueLoansQuery = useOverdueLoans();
  return (
    <>
      <PageHeader title="Przeterminowane" description="Wypożyczenia nierozliczone po terminie zwrotu" />
      <div className="rounded-xl border border-line bg-white">
        {overdueLoansQuery.isPending ? (
          <div className="flex justify-center p-8">
            <Spinner />
          </div>
        ) : overdueLoansQuery.error ? (
          <ErrorState message={describeError(overdueLoansQuery.error)} onRetry={() => overdueLoansQuery.refetch()} />
        ) : (
          <DataTable
            ariaLabel="Przeterminowane wypożyczenia"
            columns={overdueColumns}
            rows={overdueLoansQuery.data}
            getRowKey={(overdueLoan) => overdueLoan.loanId}
            emptyContent={<EmptyState title="Brak przeterminowanych wypożyczeń" />}
          />
        )}
      </div>
    </>
  );
}
