import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { StatusPill, type StatusTone } from "../../ui/StatusPill";
import { formatQuantity } from "../shared/numberFormat";
import { getItemCode } from "../stock/stockList";
import type { LoanLine, ReturnCondition } from "../loans/api";
import { RETURN_CONDITION_LABELS } from "../loans/loanList";
import {
  getFormLine,
  getReturnQtyError,
  getReturnResult,
  RETURN_RESULT_LABELS,
  type ReturnFormLine,
  type ReturnFormLines,
  type ReturnResult,
} from "./returnForm";

type ReturnLinesTableProps = {
  loanLines: LoanLine[];
  formLines: ReturnFormLines;
  isReadOnly: boolean;
  onLineChange: (loanLineId: number, formLinePatch: Partial<ReturnFormLine>) => void;
};

const RESULT_TONES: Record<ReturnResult, StatusTone> = { accept: "success", service: "warning", loss: "danger" };

const RETURN_CONDITIONS: ReturnCondition[] = ["ok", "damaged", "lost"];

// Quantity with its unit.
function formatLineQty(quantity: number, loanLine: LoanLine): string {
  return `${formatQuantity(quantity)} ${loanLine.unitSymbol}`;
}

// Loan lines with the returned quantity, technical condition and resulting outcome per line.
export function ReturnLinesTable({ loanLines, formLines, isReadOnly, onLineChange }: ReturnLinesTableProps) {
  const lineColumns: DataTableColumn<LoanLine>[] = [
    {
      key: "item",
      header: "Przedmiot",
      render: (loanLine) => (
        <>
          <span className="block font-semibold">{loanLine.modelName}</span>
          <span className="block font-mono text-xs text-muted">
            {getItemCode(loanLine)}
            {loanLine.serialNumber && ` · ${loanLine.serialNumber}`}
          </span>
        </>
      ),
    },
    { key: "issued", header: "Wydano", render: (loanLine) => formatLineQty(loanLine.qtyIssued, loanLine) },
    {
      key: "outstanding",
      header: "Pozostało",
      render: (loanLine) => (loanLine.kind === "consumable" ? "—" : formatLineQty(loanLine.qtyOutstanding, loanLine)),
    },
    {
      key: "qty",
      header: "Zwracana ilość",
      className: "w-40",
      render: (loanLine) => {
        if (loanLine.kind === "consumable") return <span className="text-xs text-muted">Materiał zużywalny — bez zwrotu</span>;
        if (loanLine.qtyOutstanding <= 0) return <span className="text-xs text-muted">Zwrócono w całości</span>;
        if (isReadOnly) return "—";
        const formLine = getFormLine(formLines, loanLine.id);
        const qtyError = getReturnQtyError(formLine.qtyText, loanLine);
        return (
          <>
            <input
              aria-label={`Zwracana ilość: ${loanLine.modelName}`}
              aria-invalid={qtyError ? true : undefined}
              inputMode="decimal"
              value={formLine.qtyText}
              onChange={(event) => onLineChange(loanLine.id, { qtyText: event.target.value })}
              className={`h-10 w-24 rounded-lg border bg-white px-3 text-sm text-ink outline-none focus:border-accent ${qtyError ? "border-danger" : "border-field-line"}`}
            />
            {qtyError && <p className="mt-1 text-xs text-danger">{qtyError}</p>}
          </>
        );
      },
    },
    {
      key: "condition",
      header: "Stan techniczny",
      className: "w-48",
      render: (loanLine) => {
        if (isReadOnly || loanLine.kind === "consumable" || loanLine.qtyOutstanding <= 0) return "—";
        const formLine = getFormLine(formLines, loanLine.id);
        return (
          <select
            aria-label={`Stan techniczny: ${loanLine.modelName}`}
            value={formLine.condition}
            onChange={(event) => onLineChange(loanLine.id, { condition: event.target.value as ReturnCondition })}
            className={`h-10 w-full rounded-lg border bg-white px-3 text-sm text-ink outline-none focus:border-accent ${formLine.condition === "ok" ? "border-field-line" : "border-danger"}`}
          >
            {RETURN_CONDITIONS.map((condition) => (
              <option key={condition} value={condition}>
                {RETURN_CONDITION_LABELS[condition]}
              </option>
            ))}
          </select>
        );
      },
    },
    {
      key: "result",
      header: "Rezultat",
      render: (loanLine) => {
        const returnResult = isReadOnly || loanLine.kind === "consumable" ? null : getReturnResult(getFormLine(formLines, loanLine.id));
        return returnResult ? <StatusPill tone={RESULT_TONES[returnResult]}>{RETURN_RESULT_LABELS[returnResult]}</StatusPill> : "—";
      },
    },
  ];

  return <DataTable ariaLabel="Pozycje do rozliczenia" columns={lineColumns} rows={loanLines} getRowKey={(loanLine) => loanLine.id} />;
}
