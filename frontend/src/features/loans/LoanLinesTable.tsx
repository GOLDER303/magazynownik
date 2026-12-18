import { Trash2 } from "lucide-react";
import type { RefObject } from "react";
import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { IconButton } from "../../ui/IconButton";
import { StatusPill } from "../../ui/StatusPill";
import { formatQuantity } from "../shared/numberFormat";
import type { StockRow } from "../stock/api";
import { getItemCode } from "../stock/stockList";
import { getLineQtyError, parseQty, type LoanFormLine } from "./loanForm";

type LoanLinesTableProps = {
  lines: LoanFormLine[];
  stockRows: StockRow[];
  conflict: { itemId: number; message: string } | null;
  qtyInputRefs: RefObject<Map<number, HTMLInputElement>>;
  onQtyChange: (itemId: number, qtyText: string) => void;
  onRemove: (itemId: number) => void;
};

type LineRow = {
  line: LoanFormLine;
  stockRow: StockRow;
};

// Issued lines with quantity inputs, inline errors and availability pills.
export function LoanLinesTable({ lines, stockRows, conflict, qtyInputRefs, onQtyChange, onRemove }: LoanLinesTableProps) {
  const lineRows = lines.flatMap((line) => {
    const stockRow = stockRows.find((storedRow) => storedRow.itemId === line.itemId);
    return stockRow ? [{ line, stockRow }] : [];
  });

  const lineColumns: DataTableColumn<LineRow>[] = [
    {
      key: "item",
      header: "Przedmiot",
      render: ({ stockRow }) => (
        <>
          <span className="block font-semibold">{stockRow.modelName}</span>
          <span className="block font-mono text-xs text-muted">
            {getItemCode(stockRow)}
            {stockRow.serialNumber && ` · ${stockRow.serialNumber}`}
          </span>
        </>
      ),
    },
    {
      key: "qty",
      header: "Ilość",
      className: "w-44",
      render: ({ line, stockRow }) => {
        const qtyError = getLineQtyError(line.qtyText, stockRow);
        const conflictMessage = conflict?.itemId === line.itemId ? conflict.message : undefined;
        const isSerializable = stockRow.kind === "serializable";
        return (
          <>
            <input
              ref={(qtyInput) => {
                if (qtyInput) qtyInputRefs.current.set(line.itemId, qtyInput);
                else qtyInputRefs.current.delete(line.itemId);
              }}
              aria-label={`Ilość: ${stockRow.modelName}`}
              aria-invalid={qtyError || conflictMessage ? true : undefined}
              inputMode="decimal"
              readOnly={isSerializable}
              title={isSerializable ? "Przedmiot seryjny wydaje się w ilości 1" : undefined}
              value={line.qtyText}
              onChange={(event) => onQtyChange(line.itemId, event.target.value)}
              className={`h-10 w-24 rounded-lg border bg-white px-3 text-sm text-ink outline-none read-only:bg-page focus:border-accent ${qtyError || conflictMessage ? "border-danger" : "border-field-line"}`}
            />
            {qtyError && <p className="mt-1 text-xs text-danger">{qtyError}</p>}
            {conflictMessage && (
              <p role="alert" className="mt-1 text-xs text-danger">
                {conflictMessage}
              </p>
            )}
          </>
        );
      },
    },
    { key: "unit", header: "Jedn.", render: ({ stockRow }) => stockRow.unitSymbol },
    {
      key: "availability",
      header: "Kontrola dostępności",
      render: ({ line, stockRow }) => {
        const isExceeded = parseQty(line.qtyText) > stockRow.qtyAvailable || conflict?.itemId === line.itemId;
        return (
          <StatusPill tone={isExceeded ? "danger" : "success"}>dostępne: {formatQuantity(stockRow.qtyAvailable)}</StatusPill>
        );
      },
    },
    {
      key: "actions",
      header: "",
      className: "w-14",
      render: ({ stockRow }) => <IconButton icon={Trash2} label={`Usuń: ${stockRow.modelName}`} onClick={() => onRemove(stockRow.itemId)} />,
    },
  ];

  return (
    <DataTable
      ariaLabel="Pozycje wypożyczenia"
      columns={lineColumns}
      rows={lineRows}
      getRowKey={({ line }) => line.itemId}
    />
  );
}
