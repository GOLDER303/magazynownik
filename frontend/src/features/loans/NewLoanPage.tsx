import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeftRight, Check, Package, UserRound, type LucideIcon } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { ApiError } from "../../api/client";
import { describeError } from "../../api/errors";
import { useAuth } from "../../auth/authContext";
import { Button } from "../../ui/Button";
import { Combobox, type ComboboxOption } from "../../ui/Combobox";
import { EmptyState } from "../../ui/EmptyState";
import { PageHeader } from "../../ui/PageHeader";
import { StatusPill } from "../../ui/StatusPill";
import { TextField } from "../../ui/TextField";
import { useToast } from "../../ui/toastContext";
import { formatDate, getLocalIsoDate } from "../shared/dateFormat";
import { formatQuantity } from "../shared/numberFormat";
import { getFullName } from "../shared/personName";
import { useStockRows, type StockRow } from "../stock/api";
import { getItemCode } from "../stock/stockList";
import { useActiveWorkers, type UserResponse } from "../users/api";
import { useCreateLoan } from "./api";
import { LoanLinesTable } from "./LoanLinesTable";
import {
  addLoanLine,
  getConflictItemId,
  getDueDateError,
  getLineQtyError,
  getLoanTotals,
  parseQty,
  type LoanFormLine,
} from "./loanForm";
import { getLoanNumber } from "./loanList";
import { WorkerCard } from "./WorkerCard";

type SubmitConflict = {
  itemId: number;
  message: string;
};

const DUE_DATE_HINT = "Termin nie może być wcześniejszy niż dziś";
const AVAILABILITY_MESSAGE = "Niewystarczająca dostępność przedmiotów";

// Text shown in the worker search once a worker is picked.
function getWorkerLabel(worker: UserResponse): string {
  return `${getFullName(worker)} (${worker.login})`;
}

// Whether the worker's name or login contains the search text.
function isWorkerMatching(worker: UserResponse, searchText: string): boolean {
  const normalizedSearch = searchText.trim().toLocaleLowerCase("pl-PL");
  return `${worker.firstName} ${worker.lastName} ${worker.login}`.toLocaleLowerCase("pl-PL").includes(normalizedSearch);
}

// Whether the stock row's name, code or serial contains the search text.
function isStockRowMatching(stockRow: StockRow, searchText: string): boolean {
  const normalizedSearch = searchText.trim().toLocaleLowerCase("pl-PL");
  const searchableText = `${stockRow.modelName} ${getItemCode(stockRow)} ${stockRow.serialNumber ?? ""}`.toLocaleLowerCase("pl-PL");
  return searchableText.includes(normalizedSearch);
}

// Numbered card of the form.
function FormSection({ title, icon: Icon, note, children }: { title: string; icon: LucideIcon; note?: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="rounded-xl border border-line bg-white">
      <header className="flex items-center gap-3 border-b border-line px-6 py-4">
        <Icon aria-hidden="true" className="size-4 text-ink-soft" />
        <h2 className="flex-1 font-semibold text-ink">{title}</h2>
        {note && <p className="text-sm font-semibold text-muted">{note}</p>}
      </header>
      <div className="flex flex-col gap-5 p-6">{children}</div>
    </section>
  );
}

// One label and value row of the summary card.
function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  const labelId = useId();
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line py-3 text-sm">
      <dt id={labelId} className="text-muted">
        {label}
      </dt>
      <dd aria-labelledby={labelId} className="text-right font-semibold text-ink">
        {children}
      </dd>
    </div>
  );
}

// Progress of the three form steps.
function StepIndicator({ doneStepCount }: { doneStepCount: number }) {
  const stepLabels = ["Pracownik", "Pozycje", "Potwierdzenie"];
  return (
    <ol aria-label="Postęp wydania" className="flex items-center gap-3 text-sm">
      {stepLabels.map((stepLabel, stepIndex) => {
        const isReached = stepIndex <= doneStepCount;
        return (
          <li key={stepLabel} aria-current={stepIndex === doneStepCount ? "step" : undefined} className="flex items-center gap-2">
            {stepIndex > 0 && <span aria-hidden="true" className="h-px w-8 bg-line" />}
            <span
              className={`flex size-6 items-center justify-center rounded-full text-xs font-bold ${isReached ? "bg-accent text-white" : "bg-[#eef1f4] text-muted"}`}
            >
              {stepIndex + 1}
            </span>
            <span className={isReached ? "font-semibold text-ink" : "text-muted"}>{stepLabel}</span>
          </li>
        );
      })}
    </ol>
  );
}

// UC-03 form issuing a loan: worker and due date, item lines with availability checks, remarks and summary.
export function NewLoanPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const workersQuery = useActiveWorkers();
  const stockQuery = useStockRows();
  const createLoanMutation = useCreateLoan();
  const qtyInputRefs = useRef(new Map<number, HTMLInputElement>());
  const [workerSearch, setWorkerSearch] = useState("");
  const [borrowerId, setBorrowerId] = useState<number | null>(null);
  const [dueDate, setDueDate] = useState("");
  const [itemSearch, setItemSearch] = useState("");
  const [lines, setLines] = useState<LoanFormLine[]>([]);
  const [remarks, setRemarks] = useState("");
  const [submitConflict, setSubmitConflict] = useState<SubmitConflict | null>(null);
  const [submitError, setSubmitError] = useState("");

  const todayIsoDate = getLocalIsoDate(new Date());
  const workers = workersQuery.data ?? [];
  const stockRows = stockQuery.data ?? [];
  const borrower = workers.find((worker) => worker.id === borrowerId);
  const dueDateError = dueDate ? getDueDateError(dueDate, todayIsoDate) : undefined;
  const loanTotals = getLoanTotals(lines, stockRows);
  const areLinesValid =
    lines.length > 0 &&
    lines.every((line) => {
      const stockRow = stockRows.find((storedRow) => storedRow.itemId === line.itemId);
      return stockRow !== undefined && getLineQtyError(line.qtyText, stockRow) === undefined;
    });
  const isHeaderValid = borrower !== undefined && dueDate !== "" && getDueDateError(dueDate, todayIsoDate) === undefined;
  const canSubmit = isHeaderValid && areLinesValid && !createLoanMutation.isPending;
  const doneStepCount = isHeaderValid ? (areLinesValid ? 2 : 1) : 0;

  const workerOptions: ComboboxOption[] = workers
    .filter((worker) => borrower !== undefined || isWorkerMatching(worker, workerSearch))
    .map((worker) => ({
      key: worker.id,
      content: (
        <>
          <span className="font-semibold">{getFullName(worker)}</span> <span className="text-muted">({worker.login})</span>
        </>
      ),
    }));
  const itemOptions: ComboboxOption[] = stockRows
    .filter((stockRow) => stockRow.isActive && stockRow.qtyAvailable > 0 && isStockRowMatching(stockRow, itemSearch))
    .map((stockRow) => ({
      key: stockRow.itemId,
      content: (
        <span className="flex items-center justify-between gap-4">
          <span>
            <span className="block font-semibold">{stockRow.modelName}</span>
            <span className="block font-mono text-xs text-muted">
              {getItemCode(stockRow)}
              {stockRow.serialNumber && ` · ${stockRow.serialNumber}`}
            </span>
          </span>
          <span className="text-xs text-muted">
            dostępne: {formatQuantity(stockRow.qtyAvailable)} {stockRow.unitSymbol}
          </span>
        </span>
      ),
    }));

  // Replaces the lines and clears errors of the previous submit.
  function updateLines(nextLines: LoanFormLine[]) {
    setLines(nextLines);
    setSubmitConflict(null);
    setSubmitError("");
  }

  // Picks a worker from the search list.
  function selectWorker(workerId: number) {
    const pickedWorker = workers.find((worker) => worker.id === workerId);
    if (!pickedWorker) return;
    setBorrowerId(workerId);
    setWorkerSearch(getWorkerLabel(pickedWorker));
  }

  // Adds the picked item, or increments and focuses its existing line.
  function selectItem(itemId: number) {
    const stockRow = stockRows.find((storedRow) => storedRow.itemId === itemId);
    if (!stockRow) return;
    const isAlreadyAdded = lines.some((line) => line.itemId === itemId);
    updateLines(addLoanLine(lines, stockRow));
    setItemSearch("");
    if (isAlreadyAdded) qtyInputRefs.current.get(itemId)?.focus();
  }

  // Sends the loan and opens its detail, or maps an availability conflict to its line.
  function submitLoan() {
    if (!borrower || !canSubmit) return;
    setSubmitConflict(null);
    setSubmitError("");
    createLoanMutation.mutate(
      {
        borrowerId: borrower.id,
        dueDate,
        remarks: remarks.trim() || null,
        lines: lines.map((line) => ({ itemId: line.itemId, qty: parseQty(line.qtyText) })),
      },
      {
        onSuccess: (createdLoan) => {
          showToast(`Wydano ${getLoanNumber(createdLoan)}`);
          navigate(`/loans/${createdLoan.id}`);
        },
        onError: (error) => {
          const conflictItemId = getConflictItemId(error, lines, stockRows);
          const errorMessage = describeError(error, { 409: error instanceof ApiError && error.message ? undefined : AVAILABILITY_MESSAGE });
          if (conflictItemId !== undefined) setSubmitConflict({ itemId: conflictItemId, message: errorMessage });
          else setSubmitError(errorMessage);
          void queryClient.invalidateQueries({ queryKey: ["stock"] });
          void queryClient.invalidateQueries({ queryKey: ["lowStock"] });
        },
      },
    );
  }

  return (
    <>
      <PageHeader title="Nowe wypożyczenie" actions={<StepIndicator doneStepCount={doneStepCount} />} />
      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-5">
        <div className="flex flex-col gap-5">
          <FormSection title="1. Pracownik wypożyczający" icon={UserRound} note="Wyszukaj po nazwisku lub loginie">
            <div className="grid grid-cols-2 gap-5">
              <Combobox
                label="Pracownik"
                isRequired
                isListShownWhenEmpty
                placeholder="Wpisz imię, nazwisko lub login…"
                inputValue={workerSearch}
                onInputChange={(searchText) => {
                  setWorkerSearch(searchText);
                  setBorrowerId(null);
                }}
                options={workerOptions}
                onSelect={selectWorker}
                emptyText="Brak aktywnych pracowników"
              />
              <TextField
                label="Planowany termin zwrotu"
                isRequired
                type="date"
                min={todayIsoDate}
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                error={dueDateError}
                hint={DUE_DATE_HINT}
              />
            </div>
            {borrower && <WorkerCard worker={borrower} todayIsoDate={todayIsoDate} />}
          </FormSection>

          <FormSection title="2. Pozycje wypożyczenia" icon={Package}>
            <Combobox
              label="Szukaj przedmiotu"
              isLabelHidden
              placeholder="Zeskanuj kod lub wpisz identyfikator, nazwę albo numer seryjny…"
              inputValue={itemSearch}
              onInputChange={setItemSearch}
              options={itemOptions}
              onSelect={selectItem}
              emptyText="Brak dostępnych przedmiotów"
            />
            {lines.length === 0 ? (
              <EmptyState title="Brak pozycji" description="Wyszukaj przedmiot, aby dodać go do wypożyczenia." />
            ) : (
              <LoanLinesTable
                lines={lines}
                stockRows={stockRows}
                conflict={submitConflict}
                qtyInputRefs={qtyInputRefs}
                onQtyChange={(itemId, qtyText) =>
                  updateLines(lines.map((line) => (line.itemId === itemId ? { ...line, qtyText } : line)))
                }
                onRemove={(itemId) => updateLines(lines.filter((line) => line.itemId !== itemId))}
              />
            )}
          </FormSection>

          <FormSection title="3. Potwierdzenie wydania" icon={Check}>
            <TextField label="Uwagi do dokumentu" value={remarks} onChange={(event) => setRemarks(event.target.value)} />
          </FormSection>
        </div>

        <section aria-label="Podsumowanie" className="rounded-xl border border-line bg-white">
          <header className="flex items-center gap-3 border-b border-line px-6 py-4">
            <Check aria-hidden="true" className="size-4 text-ink-soft" />
            <h2 className="font-semibold text-ink">Podsumowanie</h2>
          </header>
          <div className="px-6 pb-6">
            <dl>
              <SummaryRow label="Pracownik">{borrower ? getFullName(borrower) : "—"}</SummaryRow>
              <SummaryRow label="Wydaje">{user ? getFullName(user) : "—"}</SummaryRow>
              <SummaryRow label="Data wydania">{formatDate(todayIsoDate)}</SummaryRow>
              <SummaryRow label="Termin zwrotu">{formatDate(dueDate || null)}</SummaryRow>
              <SummaryRow label="Status dokumentu">
                <StatusPill tone="warning">open</StatusPill>
              </SummaryRow>
              <SummaryRow label="Pozycje">
                {loanTotals.lineCount} · łącznie {formatQuantity(loanTotals.totalQty)} {loanTotals.unitLabel}
              </SummaryRow>
            </dl>
            {submitError && (
              <p role="alert" className="mt-4 rounded-lg bg-[#fdeaea] px-3 py-2 text-sm text-danger">
                {submitError}
              </p>
            )}
            <Button className="mt-5 w-full py-3" disabled={!canSubmit} onClick={submitLoan}>
              <ArrowLeftRight aria-hidden="true" className="size-4" />
              Zatwierdź wydanie
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}
