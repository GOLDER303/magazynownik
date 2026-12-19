import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { describeError } from "../../api/errors";
import { Combobox, type ComboboxOption } from "../../ui/Combobox";
import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { ErrorState } from "../../ui/ErrorState";
import { PageHeader } from "../../ui/PageHeader";
import { Spinner } from "../../ui/Spinner";
import { useLoans, type LoanSummary } from "../loans/api";
import { getLoanDisplayStatus, getLoanNumber, LOAN_STATUS_LABELS } from "../loans/loanList";
import { LoanStatusPill } from "../loans/LoanStatusPill";
import { WorkerCard } from "../loans/WorkerCard";
import { formatDate, getLocalIsoDate } from "../shared/dateFormat";
import { getFullName } from "../shared/personName";
import { useWorkers, type UserResponse } from "../users/api";
import { useOperations } from "./api";
import { OperationsTable } from "./OperationsTable";

// Whether the worker's name or login contains the search text.
function isWorkerMatching(worker: UserResponse, searchText: string): boolean {
  const normalizedSearch = searchText.trim().toLocaleLowerCase("pl-PL");
  return `${worker.firstName} ${worker.lastName} ${worker.login}`.toLocaleLowerCase("pl-PL").includes(normalizedSearch);
}

// Loans of the picked worker with their status and a link to each document.
function WorkerLoansTable({ workerId, todayIsoDate }: { workerId: number; todayIsoDate: string }) {
  const loansQuery = useLoans({ borrowerId: workerId });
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
    { key: "issuedAt", header: "Data wydania", render: (loan) => formatDate(loan.issuedAt), getSortValue: (loan) => loan.issuedAt },
    { key: "dueDate", header: "Termin", render: (loan) => formatDate(loan.dueDate), getSortValue: (loan) => loan.dueDate ?? "" },
    { key: "lines", header: "Pozycje", render: (loan) => loan.lineCount },
    {
      key: "status",
      header: "Status",
      render: (loan) => <LoanStatusPill displayStatus={getLoanDisplayStatus(loan, todayIsoDate)} />,
      getSortValue: (loan) => LOAN_STATUS_LABELS[getLoanDisplayStatus(loan, todayIsoDate)],
    },
  ];
  if (loansQuery.isPending) return <div className="flex justify-center p-8"><Spinner /></div>;
  if (loansQuery.error) return <ErrorState message={describeError(loansQuery.error)} onRetry={() => loansQuery.refetch()} />;
  return (
    <DataTable
      ariaLabel="Wypożyczenia pracownika"
      columns={loanColumns}
      rows={loansQuery.data}
      getRowKey={(loan) => loan.id}
      emptyContent={<EmptyState title="Pracownik nie ma wypożyczeń" />}
    />
  );
}

// Operations of the picked worker.
function WorkerOperationsTable({ workerId }: { workerId: number }) {
  const operationsQuery = useOperations({ borrowerId: workerId });
  if (operationsQuery.isPending) return <div className="flex justify-center p-8"><Spinner /></div>;
  if (operationsQuery.error) return <ErrorState message={describeError(operationsQuery.error)} onRetry={() => operationsQuery.refetch()} />;
  return <OperationsTable operations={operationsQuery.data} ariaLabel="Operacje pracownika" />;
}

// Worker picker with the picked worker's card, all loans and operations.
export function WorkerHistoryPage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const workersQuery = useWorkers();
  const [workerSearch, setWorkerSearch] = useState("");
  const todayIsoDate = getLocalIsoDate(new Date());
  const workers = workersQuery.data ?? [];
  const pickedWorker = workers.find((worker) => String(worker.id) === userId);

  const workerOptions: ComboboxOption[] = workers
    .filter((worker) => isWorkerMatching(worker, workerSearch))
    .map((worker) => ({
      key: worker.id,
      content: (
        <>
          <span className="font-semibold">{getFullName(worker)}</span> <span className="text-muted">({worker.login})</span>
          {!worker.isActive && <span className="text-muted"> · nieaktywny</span>}
        </>
      ),
    }));

  return (
    <>
      <PageHeader title="Historia pracownika" description="Wypożyczenia i operacje wybranego pracownika." />
      <div className="mb-5 max-w-lg">
        <Combobox
          label="Pracownik"
          inputValue={workerSearch}
          onInputChange={setWorkerSearch}
          options={workerOptions}
          isListShownWhenEmpty
          placeholder="Szukaj pracownika po imieniu lub loginie…"
          onSelect={(workerId) => {
            setWorkerSearch("");
            navigate(`/history/worker/${workerId}`);
          }}
        />
      </div>
      {workersQuery.error ? (
        <ErrorState message={describeError(workersQuery.error)} onRetry={() => workersQuery.refetch()} />
      ) : pickedWorker ? (
        <div className="flex flex-col gap-5">
          <WorkerCard worker={pickedWorker} todayIsoDate={todayIsoDate} />
          <section aria-label="Wypożyczenia pracownika" className="rounded-xl border border-line bg-white">
            <h2 className="border-b border-line px-4 py-3 text-sm font-semibold text-ink">Wypożyczenia</h2>
            <WorkerLoansTable workerId={pickedWorker.id} todayIsoDate={todayIsoDate} />
          </section>
          <section aria-label="Operacje pracownika" className="rounded-xl border border-line bg-white">
            <h2 className="border-b border-line px-4 py-3 text-sm font-semibold text-ink">Operacje</h2>
            <WorkerOperationsTable workerId={pickedWorker.id} />
          </section>
        </div>
      ) : (
        <div className="rounded-xl border border-line bg-white p-8">
          <EmptyState title="Wybierz pracownika" description="Wyszukaj pracownika, aby zobaczyć jego historię." />
        </div>
      )}
    </>
  );
}
