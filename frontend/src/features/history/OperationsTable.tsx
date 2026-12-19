import { Link } from "react-router";
import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { StatusPill } from "../../ui/StatusPill";
import { ReturnConditionPill } from "../loans/ReturnConditionPill";
import { getLoanNumber } from "../loans/loanList";
import { formatDate } from "../shared/dateFormat";
import { formatQuantity } from "../shared/numberFormat";
import { getFullName } from "../shared/personName";
import { getItemCode } from "../stock/stockList";
import type { Operation } from "./api";

// Display text of the loan document an operation belongs to.
function getOperationLoanNumber(operation: Operation): string {
  return getLoanNumber({ id: operation.loanId, issuedAt: operation.at });
}

const operationColumns: DataTableColumn<Operation>[] = [
  { key: "at", header: "Data", render: (operation) => formatDate(operation.at), getSortValue: (operation) => operation.at },
  {
    key: "type",
    header: "Typ",
    render: (operation) => <StatusPill tone={operation.type === "issue" ? "info" : "success"}>{operation.type === "issue" ? "Wydanie" : "Zwrot"}</StatusPill>,
  },
  {
    key: "document",
    header: "Dokument",
    render: (operation) => (
      <Link to={`/loans/${operation.loanId}`} className="font-mono text-[13px] font-semibold text-ink hover:text-accent">
        {getOperationLoanNumber(operation)}
      </Link>
    ),
  },
  {
    key: "item",
    header: "Przedmiot",
    render: (operation) => (
      <>
        <span className="block font-semibold">{operation.modelName}</span>
        <span className="block font-mono text-xs text-muted">{operation.serialNumber ?? getItemCode(operation)}</span>
      </>
    ),
    getSortValue: (operation) => operation.modelName,
  },
  {
    key: "qty",
    header: "Ilość",
    render: (operation) => (
      <span className="whitespace-nowrap">
        {formatQuantity(operation.qty)} {operation.unitSymbol}
      </span>
    ),
  },
  { key: "condition", header: "Stan", render: (operation) => (operation.condition ? <ReturnConditionPill condition={operation.condition} /> : "—") },
  { key: "performedBy", header: "Wykonał", render: (operation) => getFullName(operation.performedBy) },
  { key: "borrower", header: "Pracownik", render: (operation) => getFullName(operation.borrower) },
];

// Table of warehouse operations with a type pill, loan link and condition of returns.
export function OperationsTable({ operations, ariaLabel }: { operations: Operation[]; ariaLabel: string }) {
  return (
    <DataTable
      ariaLabel={ariaLabel}
      columns={operationColumns}
      rows={operations}
      getRowKey={(operation) => `${operation.type}-${operation.loanId}-${operation.itemId}-${operation.at}`}
      emptyContent={<EmptyState title="Brak operacji spełniających kryteria" />}
    />
  );
}
