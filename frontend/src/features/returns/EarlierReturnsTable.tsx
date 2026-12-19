import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { formatDate } from "../shared/dateFormat";
import { formatQuantity } from "../shared/numberFormat";
import { getFullName } from "../shared/personName";
import type { LoanDetail, LoanReturn } from "../loans/api";
import { ReturnConditionPill } from "../loans/ReturnConditionPill";

// Returns already registered on the loan, newest first.
export function EarlierReturnsTable({ loan }: { loan: LoanDetail }) {
  const getLine = (loanReturn: LoanReturn) => loan.lines.find((loanLine) => loanLine.id === loanReturn.loanLineId);
  const returnColumns: DataTableColumn<LoanReturn>[] = [
    { key: "date", header: "Data", render: (loanReturn) => formatDate(loanReturn.returnedAt) },
    { key: "item", header: "Przedmiot", render: (loanReturn) => getLine(loanReturn)?.modelName ?? "—" },
    {
      key: "qty",
      header: "Ilość",
      render: (loanReturn) => `${formatQuantity(loanReturn.qty)} ${getLine(loanReturn)?.unitSymbol ?? ""}`,
    },
    { key: "condition", header: "Stan", render: (loanReturn) => <ReturnConditionPill condition={loanReturn.condition} /> },
    { key: "receivedBy", header: "Przyjął", render: (loanReturn) => getFullName(loanReturn.receivedBy) },
    { key: "comment", header: "Uwagi", render: (loanReturn) => loanReturn.comment ?? "—" },
  ];
  const newestFirstReturns = [...loan.returns].sort((leftReturn, rightReturn) => rightReturn.id - leftReturn.id);
  return (
    <DataTable
      ariaLabel="Wcześniejsze zwroty"
      columns={returnColumns}
      rows={newestFirstReturns}
      getRowKey={(loanReturn) => loanReturn.id}
      emptyContent={<EmptyState title="Brak wcześniejszych zwrotów" />}
    />
  );
}
