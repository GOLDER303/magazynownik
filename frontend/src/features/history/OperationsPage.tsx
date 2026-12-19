import { describeError } from "../../api/errors";
import { useState } from "react";
import { ErrorState } from "../../ui/ErrorState";
import { PageHeader } from "../../ui/PageHeader";
import { Select } from "../../ui/Select";
import { Spinner } from "../../ui/Spinner";
import { TextField } from "../../ui/TextField";
import { getFullName } from "../shared/personName";
import { useWarehousemen, useWorkers } from "../users/api";
import { useOperations, type OperationType } from "./api";
import { OperationsTable } from "./OperationsTable";

type OperationFilters = {
  from: string;
  to: string;
  type: OperationType | "";
  performedById: string;
  borrowerId: string;
};

const EMPTY_OPERATION_FILTERS: OperationFilters = { from: "", to: "", type: "", performedById: "", borrowerId: "" };

// Unified issue and return history with date, type, performer and worker filters.
export function OperationsPage() {
  const [operationFilters, setOperationFilters] = useState<OperationFilters>(EMPTY_OPERATION_FILTERS);
  const operationsQuery = useOperations({
    from: operationFilters.from,
    to: operationFilters.to,
    type: operationFilters.type || undefined,
    performedById: operationFilters.performedById ? Number(operationFilters.performedById) : undefined,
    borrowerId: operationFilters.borrowerId ? Number(operationFilters.borrowerId) : undefined,
  });
  const warehousemenQuery = useWarehousemen();
  const workersQuery = useWorkers();

  // Updates one filter.
  function setOperationFilter<TKey extends keyof OperationFilters>(filterKey: TKey, filterValue: OperationFilters[TKey]) {
    setOperationFilters((previousFilters) => ({ ...previousFilters, [filterKey]: filterValue }));
  }

  return (
    <>
      <PageHeader title="Operacje magazynowe" description="Wydania i zwroty od najnowszych." />
      <div className="rounded-xl border border-line bg-white">
        <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
          <TextField label="Data od" type="date" value={operationFilters.from} onChange={(event) => setOperationFilter("from", event.target.value)} />
          <TextField label="Data do" type="date" value={operationFilters.to} onChange={(event) => setOperationFilter("to", event.target.value)} />
          <Select label="Typ" value={operationFilters.type} onChange={(event) => setOperationFilter("type", event.target.value as OperationFilters["type"])} className="w-44">
            <option value="">Wszystkie</option>
            <option value="issue">Wydanie</option>
            <option value="return">Zwrot</option>
          </Select>
          <Select label="Wykonał" value={operationFilters.performedById} onChange={(event) => setOperationFilter("performedById", event.target.value)} className="w-52">
            <option value="">Wszyscy</option>
            {(warehousemenQuery.data ?? []).map((warehouseman) => (
              <option key={warehouseman.id} value={warehouseman.id}>
                {getFullName(warehouseman)}
              </option>
            ))}
          </Select>
          <Select label="Pracownik" value={operationFilters.borrowerId} onChange={(event) => setOperationFilter("borrowerId", event.target.value)} className="w-52">
            <option value="">Wszyscy</option>
            {(workersQuery.data ?? []).map((worker) => (
              <option key={worker.id} value={worker.id}>
                {getFullName(worker)}
              </option>
            ))}
          </Select>
        </div>
        {operationsQuery.isPending ? (
          <div className="flex justify-center p-8">
            <Spinner />
          </div>
        ) : operationsQuery.error ? (
          <ErrorState message={describeError(operationsQuery.error)} onRetry={() => operationsQuery.refetch()} />
        ) : (
          <OperationsTable operations={operationsQuery.data} ariaLabel="Operacje magazynowe" />
        )}
      </div>
    </>
  );
}
