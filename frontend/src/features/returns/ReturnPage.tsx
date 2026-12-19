import { useQueryClient } from "@tanstack/react-query";
import { Check, CheckCircle2, Clock, History, Package, Search, XCircle } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { ApiError } from "../../api/client";
import { describeError } from "../../api/errors";
import { useAuth } from "../../auth/authContext";
import { Button } from "../../ui/Button";
import { ErrorState } from "../../ui/ErrorState";
import { PageHeader } from "../../ui/PageHeader";
import { Select } from "../../ui/Select";
import { Spinner } from "../../ui/Spinner";
import { TextField } from "../../ui/TextField";
import { useToast } from "../../ui/toastContext";
import { formatDate, getDaysBetween, getDaysOverdueLabel, getLocalIsoDate } from "../shared/dateFormat";
import { getFullName } from "../shared/personName";
import { useDebouncedValue } from "../shared/useDebouncedValue";
import { useActiveWorkers } from "../users/api";
import { useLoan, useLoans, useReturnLoan, type LoanDetail, type LoanStatus, type LoanSummary } from "../loans/api";
import { HeaderField } from "../loans/HeaderField";
import { getLoanDisplayStatus, getLoanNumber } from "../loans/loanList";
import { LoanStatusPill } from "../loans/LoanStatusPill";
import { EarlierReturnsTable } from "./EarlierReturnsTable";
import {
  canSubmitReturn,
  getDefectLines,
  getFormLine,
  getPredictedLoanStatus,
  getReturnedLineCount,
  getReturnRequest,
  type ReturnFormLine,
  type ReturnFormLines,
} from "./returnForm";
import { ReturnLinesTable } from "./ReturnLinesTable";
import { filterLoansByDocument } from "./returnSearch";
import { ReturnSidePanel } from "./ReturnSidePanel";

type ReturnSearch = {
  documentText: string;
  itemText: string;
  borrowerId: string;
};

type ReturnFormState = {
  loanId: number | null;
  formLines: ReturnFormLines;
};

const EMPTY_RETURN_SEARCH: ReturnSearch = { documentText: "", itemText: "", borrowerId: "" };
const RETURNABLE_STATUSES: LoanStatus[] = ["open", "partially_returned"];
const SEARCH_DEBOUNCE_MS = 300;

const LINK_BUTTON_CLASS =
  "inline-flex items-center gap-2 rounded-lg border border-field-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-page";

// Card with an icon title above its content.
function Card({ title, icon: Icon, children }: { title: string; icon: typeof Search; children: ReactNode }) {
  return (
    <section aria-label={title} className="rounded-xl border border-line bg-white">
      <h2 className="flex items-center gap-2 border-b border-line px-6 py-4 font-semibold text-ink">
        <Icon aria-hidden="true" className="size-4" />
        {title}
      </h2>
      {children}
    </section>
  );
}

// Whether any search field is filled.
function hasSearchCriteria(returnSearch: ReturnSearch): boolean {
  return returnSearch.itemText.trim() !== "" || returnSearch.documentText.trim() !== "" || returnSearch.borrowerId !== "";
}

// Open loans matching the search: document number, item text and worker.
function useMatchingLoans(returnSearch: ReturnSearch) {
  const hasCriteria = hasSearchCriteria(returnSearch);
  const loansQuery = useLoans(
    {
      status: RETURNABLE_STATUSES,
      borrowerId: returnSearch.borrowerId ? Number(returnSearch.borrowerId) : undefined,
      itemQuery: returnSearch.itemText,
    },
    { isEnabled: hasCriteria },
  );
  const matchingLoans = filterLoansByDocument(loansQuery.data ?? [], returnSearch.documentText);
  return { hasCriteria, matchingLoans, isSearching: loansQuery.isFetching, loansError: loansQuery.error, refetchLoans: loansQuery.refetch };
}

// Selected loan's document number, worker, dates and status.
function SelectedLoanHeader({ loan, todayIsoDate }: { loan: LoanDetail; todayIsoDate: string }) {
  const displayStatus = getLoanDisplayStatus(loan, todayIsoDate);
  return (
    <section aria-label="Wybrane wypożyczenie" className="rounded-lg border border-line bg-page px-5 py-4">
      <dl className="flex flex-wrap items-start gap-x-8 gap-y-3">
        <HeaderField label="Dokument">
          <span className="font-mono">{getLoanNumber(loan)}</span>
        </HeaderField>
        <HeaderField label="Pracownik">{getFullName(loan.borrower)}</HeaderField>
        <HeaderField label="Data wydania">{formatDate(loan.issuedAt)}</HeaderField>
        <HeaderField label="Termin zwrotu">
          {displayStatus === "overdue" && loan.dueDate ? (
            <span className="text-danger">
              {formatDate(loan.dueDate)} ({getDaysOverdueLabel(getDaysBetween(loan.dueDate, todayIsoDate))})
            </span>
          ) : (
            formatDate(loan.dueDate)
          )}
        </HeaderField>
        <HeaderField label="Status dokumentu">
          <LoanStatusPill displayStatus={displayStatus} />
        </HeaderField>
      </dl>
    </section>
  );
}

// Loans matching the search, each with a button to pick it.
function MatchingLoansList({ loans, onPick }: { loans: LoanSummary[]; onPick: (loanId: number) => void }) {
  return (
    <ul aria-label="Znalezione wypożyczenia" className="divide-y divide-line rounded-lg border border-line">
      {loans.map((loan) => (
        <li key={loan.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
          <span>
            <span className="font-mono font-semibold">{getLoanNumber(loan)}</span>
            <span className="ml-3 text-muted">
              {getFullName(loan.borrower)} · termin {formatDate(loan.dueDate)}
            </span>
          </span>
          <Button variant="secondary" aria-label={`Wybierz ${getLoanNumber(loan)}`} onClick={() => onPick(loan.id)}>
            Wybierz
          </Button>
        </li>
      ))}
    </ul>
  );
}

// Return registration at /loans/return: find an open loan, settle its lines with a condition and submit.
export function ReturnPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const workersQuery = useActiveWorkers();
  const returnLoanMutation = useReturnLoan();
  const [returnSearch, setReturnSearch] = useState<ReturnSearch>(EMPTY_RETURN_SEARCH);
  const [returnFormState, setReturnFormState] = useState<ReturnFormState>({ loanId: null, formLines: {} });
  const todayIsoDate = getLocalIsoDate(new Date());

  const debouncedSearch = useDebouncedValue(returnSearch, SEARCH_DEBOUNCE_MS);
  const isSearchSettled = hasSearchCriteria(returnSearch) ? debouncedSearch === returnSearch : true;
  const activeSearch = hasSearchCriteria(returnSearch) ? debouncedSearch : EMPTY_RETURN_SEARCH;
  const pickedLoanId = Number(searchParams.get("loanId")) || null;
  const { hasCriteria, matchingLoans, isSearching, loansError, refetchLoans } = useMatchingLoans(activeSearch);
  const isPickedLoanMatching = matchingLoans.some((loan) => loan.id === pickedLoanId);
  const selectedLoanId = !hasCriteria
    ? pickedLoanId
    : matchingLoans.length === 1
      ? matchingLoans[0].id
      : isPickedLoanMatching
        ? pickedLoanId
        : null;
  const loanQuery = useLoan(selectedLoanId ?? 0, { isEnabled: selectedLoanId !== null });
  const selectedLoan = selectedLoanId !== null ? loanQuery.data : undefined;

  // Keeps the address on the selected loan once the search has settled.
  useEffect(() => {
    if (isSearchSettled && selectedLoanId !== null && selectedLoanId !== pickedLoanId) {
      setSearchParams({ loanId: String(selectedLoanId) }, { replace: true });
    }
  }, [isSearchSettled, selectedLoanId, pickedLoanId, setSearchParams]);

  // Drops the error of an earlier submit when another loan is selected.
  const { reset: resetReturnMutation } = returnLoanMutation;
  useEffect(() => {
    resetReturnMutation();
  }, [selectedLoanId, resetReturnMutation]);

  const formLines = returnFormState.loanId === selectedLoanId ? returnFormState.formLines : {};
  const loanLines = selectedLoan?.lines ?? [];
  const returnedLineCount = getReturnedLineCount(loanLines, formLines);
  const isReturnable = selectedLoan !== undefined && RETURNABLE_STATUSES.includes(selectedLoan.status);
  const canSubmit = isReturnable && canSubmitReturn(loanLines, formLines) && !returnLoanMutation.isPending;

  // Updates the search fields and drops the loan chosen through the address.
  function changeSearch(searchPatch: Partial<ReturnSearch>) {
    setReturnSearch({ ...returnSearch, ...searchPatch });
    if (searchParams.has("loanId")) setSearchParams({}, { replace: true });
  }

  // Selects a loan by putting its id into the address.
  function pickLoan(loanId: number) {
    setSearchParams({ loanId: String(loanId) });
  }

  // Updates one line of the return form.
  function changeLine(loanLineId: number, formLinePatch: Partial<ReturnFormLine>) {
    returnLoanMutation.reset();
    setReturnFormState({
      loanId: selectedLoanId,
      formLines: { ...formLines, [loanLineId]: { ...getFormLine(formLines, loanLineId), ...formLinePatch } },
    });
  }

  // Sends the returned lines; on success clears the form and keeps the loan selected.
  function submitReturn() {
    if (!selectedLoan || !canSubmit) return;
    const loanNumber = getLoanNumber(selectedLoan);
    returnLoanMutation.mutate(
      { loanId: selectedLoan.id, returnRequest: getReturnRequest(loanLines, formLines) },
      {
        onSuccess: () => {
          showToast(`Przyjęto zwrot ${loanNumber}`);
          setReturnFormState({ loanId: null, formLines: {} });
          setReturnSearch(EMPTY_RETURN_SEARCH);
          pickLoan(selectedLoan.id);
        },
        onError: (error) => {
          if (error instanceof ApiError && error.status === 409) void queryClient.invalidateQueries({ queryKey: ["loans"] });
        },
      },
    );
  }

  const submitErrorMessage = returnLoanMutation.error
    ? describeError(returnLoanMutation.error, {
        400: "Niepoprawne dane zwrotu — sprawdź ilości",
        409: "Dokument jest już rozliczony lub anulowany",
      })
    : undefined;

  return (
    <>
      <PageHeader
        title="Rejestracja zwrotu"
        actions={
          <>
            {selectedLoan && (
              <Link to={`/loans/${selectedLoan.id}`} className={LINK_BUTTON_CLASS}>
                <History aria-hidden="true" className="size-4" />
                Historia dokumentu
              </Link>
            )}
            <Button disabled={!canSubmit} onClick={submitReturn}>
              <Check aria-hidden="true" className="size-4" />
              Zatwierdź zwrot
            </Button>
          </>
        }
      />
      {submitErrorMessage && (
        <p role="alert" className="mb-4 text-sm text-danger">
          {submitErrorMessage}
        </p>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-5">
        <div className="flex flex-col gap-5">
          <Card title="Wyszukaj wypożyczenie" icon={Search}>
            <div className="flex flex-col gap-4 p-6">
              <p className="text-xs text-muted">Po numerze dokumentu, identyfikatorze przedmiotu lub pracowniku.</p>
              <div className="grid grid-cols-3 gap-4">
                <TextField
                  label="Numer dokumentu"
                  placeholder="WYP/2026/0001"
                  value={returnSearch.documentText}
                  onChange={(event) => changeSearch({ documentText: event.target.value })}
                />
                <TextField
                  label="Identyfikator przedmiotu"
                  placeholder="IT-0001 lub nr seryjny"
                  value={returnSearch.itemText}
                  onChange={(event) => changeSearch({ itemText: event.target.value })}
                />
                <Select
                  label="Pracownik"
                  value={returnSearch.borrowerId}
                  onChange={(event) => changeSearch({ borrowerId: event.target.value })}
                >
                  <option value="">Wszyscy pracownicy</option>
                  {(workersQuery.data ?? []).map((worker) => (
                    <option key={worker.id} value={worker.id}>
                      {getFullName(worker)}
                    </option>
                  ))}
                </Select>
              </div>
              {hasCriteria && selectedLoanId === null && (
                loansError ? (
                  <ErrorState message={describeError(loansError)} onRetry={() => refetchLoans()} />
                ) : isSearching || !isSearchSettled ? (
                  <div className="flex justify-center p-4">
                    <Spinner />
                  </div>
                ) : matchingLoans.length === 0 ? (
                  <p className="text-sm text-muted">Nie znaleziono otwartego wypożyczenia</p>
                ) : (
                  <MatchingLoansList loans={matchingLoans} onPick={pickLoan} />
                )
              )}
              {selectedLoanId !== null && loanQuery.isPending && (
                <div className="flex justify-center p-4">
                  <Spinner />
                </div>
              )}
              {selectedLoanId !== null && loanQuery.error && (
                <ErrorState
                  message={describeError(loanQuery.error, { 404: "Nie znaleziono wypożyczenia" })}
                  onRetry={() => loanQuery.refetch()}
                />
              )}
              {selectedLoan && <SelectedLoanHeader loan={selectedLoan} todayIsoDate={todayIsoDate} />}
              {selectedLoan && !isReturnable && (
                <div className="flex items-center justify-between gap-4 rounded-lg border border-line bg-page px-5 py-4 text-sm">
                  <span className="flex items-center gap-2 font-semibold text-ink">
                    {selectedLoan.status === "settled" ? (
                      <CheckCircle2 aria-hidden="true" className="size-4 text-[#1e7b3c]" />
                    ) : (
                      <XCircle aria-hidden="true" className="size-4 text-danger" />
                    )}
                    {selectedLoan.status === "settled" ? "Dokument rozliczony" : "Dokument anulowany"}
                  </span>
                  <Link to={`/loans/${selectedLoan.id}`} className="font-semibold text-ink hover:text-accent">
                    Przejdź do dokumentu
                  </Link>
                </div>
              )}
            </div>
          </Card>
          {selectedLoan && (
            <>
              <Card title="Pozycje do rozliczenia" icon={Package}>
                <ReturnLinesTable loanLines={loanLines} formLines={formLines} isReadOnly={!isReturnable} onLineChange={changeLine} />
              </Card>
              <Card title="Wcześniejsze zwroty w tym dokumencie" icon={Clock}>
                <EarlierReturnsTable loan={selectedLoan} />
              </Card>
            </>
          )}
        </div>
        {selectedLoan && isReturnable && (
          <ReturnSidePanel
            defectLines={getDefectLines(loanLines, formLines)}
            formLines={formLines}
            receiverName={user ? getFullName(user) : "—"}
            returnDateText={formatDate(todayIsoDate)}
            predictedStatus={getPredictedLoanStatus(loanLines, formLines)}
            returnedLineCount={returnedLineCount}
            canSubmit={canSubmit}
            isPending={returnLoanMutation.isPending}
            onLineChange={changeLine}
            onSubmit={submitReturn}
          />
        )}
      </div>
    </>
  );
}
