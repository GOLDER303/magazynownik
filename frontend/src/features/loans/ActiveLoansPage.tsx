import { Plus, Search, Undo2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { describeError } from "../../api/errors";
import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { ErrorState } from "../../ui/ErrorState";
import { PageHeader } from "../../ui/PageHeader";
import { Select } from "../../ui/Select";
import { Spinner } from "../../ui/Spinner";
import { formatDate, getLocalIsoDate } from "../shared/dateFormat";
import { getFullName } from "../shared/personName";
import { useActiveLoans, type LoanSummary } from "./api";
import {
  EMPTY_LOAN_FILTERS,
  filterLoans,
  getLoanDisplayStatus,
  getLoanNumber,
  LOAN_STATUS_LABELS,
  type LoanDisplayStatus,
  type LoanFilters,
} from "./loanList";
import { LoanStatusPill } from "./LoanStatusPill";

const ACTIVE_DISPLAY_STATUSES: LoanDisplayStatus[] = ["open", "partially_returned", "overdue"];

// List of open and partially returned loans with search, status filter and links to their details.
export function ActiveLoansPage() {
  const navigate = useNavigate();
  const loansQuery = useActiveLoans();
  const [loanFilters, setLoanFilters] = useState<LoanFilters>(EMPTY_LOAN_FILTERS);
  const todayIsoDate = getLocalIsoDate(new Date());
  const shownLoans = filterLoans(loansQuery.data ?? [], loanFilters, todayIsoDate);

  const loanColumns: DataTableColumn<LoanSummary>[] = [
    {
      key: "number",
      header: "Dokument",
      render: (loan) => (
        <Link to={`/loans/${loan.id}`} className="font-mono text-[13px] font-semibold text-ink hover:text-accent">
          {getLoanNumber(loan)}
        </Link>
      ),
      getSortValue: (loan) => loan.id,
    },
    {
      key: "borrower",
      header: "Pracownik",
      render: (loan) => <span className="font-semibold">{getFullName(loan.borrower)}</span>,
      getSortValue: (loan) => `${loan.borrower.lastName} ${loan.borrower.firstName}`,
    },
    { key: "issuedAt", header: "Data wydania", render: (loan) => formatDate(loan.issuedAt), getSortValue: (loan) => loan.issuedAt },
    { key: "dueDate", header: "Termin", render: (loan) => formatDate(loan.dueDate), getSortValue: (loan) => loan.dueDate ?? "" },
    {
      key: "lines",
      header: "Pozycje",
      render: (loan) => (
        <span title="Otwarte / wszystkie">
          {loan.openLineCount}/{loan.lineCount}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (loan) => <LoanStatusPill displayStatus={getLoanDisplayStatus(loan, todayIsoDate)} />,
      getSortValue: (loan) => LOAN_STATUS_LABELS[getLoanDisplayStatus(loan, todayIsoDate)],
    },
    {
      key: "actions",
      header: "",
      render: (loan) => (
        <Link
          to={`/loans/return?loanId=${loan.id}`}
          className="inline-flex items-center gap-2 rounded-lg border border-field-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-page"
        >
          <Undo2 aria-hidden="true" className="size-3.5" />
          Przyjmij zwrot
        </Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Aktywne wypożyczenia"
        actions={
          <Link
            to="/loans/new"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            <Plus aria-hidden="true" className="size-4" />
            Nowe wypożyczenie
          </Link>
        }
      />
      <div className="rounded-xl border border-line bg-white">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <label className="relative min-w-64 flex-1">
            <Search aria-hidden="true" className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
            <input
              type="search"
              aria-label="Szukaj wypożyczeń"
              placeholder="Szukaj po pracowniku lub numerze dokumentu…"
              value={loanFilters.searchText}
              onChange={(event) => setLoanFilters({ ...loanFilters, searchText: event.target.value })}
              className="h-11 w-full rounded-lg border border-field-line bg-white pr-3 pl-9 text-sm text-ink outline-none focus:border-accent"
            />
          </label>
          <Select
            label="Filtr statusu"
            isLabelHidden
            value={loanFilters.displayStatus}
            onChange={(event) => setLoanFilters({ ...loanFilters, displayStatus: event.target.value as LoanFilters["displayStatus"] })}
            className="w-56"
          >
            <option value="">Status: wszystkie</option>
            {ACTIVE_DISPLAY_STATUSES.map((displayStatus) => (
              <option key={displayStatus} value={displayStatus}>
                {LOAN_STATUS_LABELS[displayStatus]}
              </option>
            ))}
          </Select>
        </div>
        {loansQuery.isPending ? (
          <div className="flex justify-center p-8">
            <Spinner />
          </div>
        ) : loansQuery.error ? (
          <ErrorState message={describeError(loansQuery.error)} onRetry={() => loansQuery.refetch()} />
        ) : (
          <DataTable
            ariaLabel="Aktywne wypożyczenia"
            columns={loanColumns}
            rows={shownLoans}
            getRowKey={(loan) => loan.id}
            onRowClick={(loan) => navigate(`/loans/${loan.id}`)}
            emptyContent={<EmptyState title="Brak wypożyczeń spełniających kryteria" />}
          />
        )}
      </div>
    </>
  );
}
