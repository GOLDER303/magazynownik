import { ChevronDown, ChevronRight } from "lucide-react";
import { Fragment, useState } from "react";
import { describeError } from "../../api/errors";
import { EmptyState } from "../../ui/EmptyState";
import { ErrorState } from "../../ui/ErrorState";
import { PageHeader } from "../../ui/PageHeader";
import { Spinner } from "../../ui/Spinner";
import { getLoanDisplayStatus, getLoanNumber } from "../loans/loanList";
import { LoanStatusPill } from "../loans/LoanStatusPill";
import { formatDate, getLocalIsoDate } from "../shared/dateFormat";
import { formatQuantity } from "../shared/numberFormat";
import { useMyLoans, type MyLoan } from "./api";
import { getLinesSummary } from "./myLoans";

type LoansTab = "active" | "history";

const LOANS_TABS: { key: LoansTab; label: string }[] = [
  { key: "active", label: "Aktywne" },
  { key: "history", label: "Historia" },
];

const HEADER_CELL_CLASS = "px-4 py-3 text-left text-[11px] font-semibold tracking-wider text-muted uppercase";

// Lines of one loan with issued and returned quantities.
function LoanLinesTable({ loan }: { loan: MyLoan }) {
  return (
    <table aria-label={`Pozycje ${getLoanNumber(loan)}`} className="w-full text-sm">
      <thead>
        <tr>
          <th scope="col" className={HEADER_CELL_CLASS}>Przedmiot</th>
          <th scope="col" className={HEADER_CELL_CLASS}>Nr seryjny</th>
          <th scope="col" className={HEADER_CELL_CLASS}>Wydano</th>
          <th scope="col" className={HEADER_CELL_CLASS}>Zwrócono</th>
        </tr>
      </thead>
      <tbody>
        {loan.lines.map((loanLine) => (
          <tr key={loanLine.id}>
            <td className="px-4 py-2 font-semibold">{loanLine.modelName}</td>
            <td className="px-4 py-2 font-mono text-[13px]">{loanLine.serialNumber ?? "—"}</td>
            <td className="px-4 py-2">{formatQuantity(loanLine.qtyIssued)} {loanLine.unitSymbol}</td>
            <td className="px-4 py-2">{loanLine.kind === "consumable" ? "—" : `${formatQuantity(loanLine.qtyReturned)} ${loanLine.unitSymbol}`}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// The worker's own loans split into active and history, rows expand to their lines; read-only.
export function MyLoansPage() {
  const myLoansQuery = useMyLoans();
  const [activeTab, setActiveTab] = useState<LoansTab>("active");
  const [expandedLoanIds, setExpandedLoanIds] = useState<Set<number>>(new Set());
  const todayIsoDate = getLocalIsoDate(new Date());
  const shownLoans = (myLoansQuery.data ?? []).filter(
    (loan) => (loan.status === "open" || loan.status === "partially_returned") === (activeTab === "active"),
  );

  // Expands or collapses the lines of one loan.
  function toggleLoan(loanId: number) {
    setExpandedLoanIds((previousIds) => {
      const nextIds = new Set(previousIds);
      if (!nextIds.delete(loanId)) nextIds.add(loanId);
      return nextIds;
    });
  }

  return (
    <>
      <PageHeader title="Moje wypożyczenia" description="Sprzęt wypożyczony na Twoje konto." />
      <div role="tablist" aria-label="Rodzaj wypożyczeń" className="mb-5 flex gap-1 border-b border-line">
        {LOANS_TABS.map((loansTab) => (
          <button
            key={loansTab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === loansTab.key}
            onClick={() => setActiveTab(loansTab.key)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
              activeTab === loansTab.key ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {loansTab.label}
          </button>
        ))}
      </div>
      <div className="rounded-xl border border-line bg-white">
        {myLoansQuery.isPending ? (
          <div className="flex justify-center p-8">
            <Spinner />
          </div>
        ) : myLoansQuery.error ? (
          <ErrorState message={describeError(myLoansQuery.error)} onRetry={() => myLoansQuery.refetch()} />
        ) : shownLoans.length === 0 ? (
          <div className="px-4 py-8">
            <EmptyState title="Brak wypożyczeń" />
          </div>
        ) : (
          <table aria-label="Moje wypożyczenia" className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-[#fafbfc]">
                <th scope="col" className="w-10 px-4 py-3">
                  <span className="sr-only">Pozycje</span>
                </th>
                <th scope="col" className={HEADER_CELL_CLASS}>Dokument</th>
                <th scope="col" className={HEADER_CELL_CLASS}>Przedmioty</th>
                <th scope="col" className={HEADER_CELL_CLASS}>Data wydania</th>
                <th scope="col" className={HEADER_CELL_CLASS}>Termin zwrotu</th>
                <th scope="col" className={HEADER_CELL_CLASS}>Status</th>
              </tr>
            </thead>
            <tbody>
              {shownLoans.map((loan) => {
                const isExpanded = expandedLoanIds.has(loan.id);
                const ToggleIcon = isExpanded ? ChevronDown : ChevronRight;
                return (
                  <Fragment key={loan.id}>
                    <tr className="border-b border-line">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          aria-label={`${isExpanded ? "Ukryj" : "Pokaż"} pozycje ${getLoanNumber(loan)}`}
                          onClick={() => toggleLoan(loan.id)}
                          className="text-muted hover:text-ink"
                        >
                          <ToggleIcon aria-hidden="true" className="size-4" />
                        </button>
                      </td>
                      <td className="px-4 py-3 font-mono text-[13px] font-semibold">{getLoanNumber(loan)}</td>
                      <td className="px-4 py-3">{getLinesSummary(loan.lines)}</td>
                      <td className="px-4 py-3">{formatDate(loan.issuedAt)}</td>
                      <td className="px-4 py-3">{formatDate(loan.dueDate)}</td>
                      <td className="px-4 py-3">
                        <LoanStatusPill displayStatus={getLoanDisplayStatus(loan, todayIsoDate)} />
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="border-b border-line bg-[#fafbfc]">
                        <td colSpan={6} className="px-4 py-3">
                          <LoanLinesTable loan={loan} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
