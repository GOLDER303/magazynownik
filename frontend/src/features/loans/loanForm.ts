import { ApiError } from "../../api/client";
import { formatQuantity } from "../shared/numberFormat";
import type { StockRow } from "../stock/api";

export type LoanFormLine = {
  itemId: number;
  qtyText: string;
};

export type LoanTotals = {
  lineCount: number;
  totalQty: number;
  unitLabel: string;
};

const QTY_PATTERN = /^\d+([.,]\d+)?$/;
const MIXED_UNITS_LABEL = "szt.";

// Rounds to the 3 decimals of a decimal(12,3) column.
function roundQuantity(quantity: number): number {
  return Math.round(quantity * 1000) / 1000;
}

// Quantity typed with a dot or comma, NaN when not a number.
export function parseQty(qtyText: string): number {
  const trimmedText = qtyText.trim();
  return QTY_PATTERN.test(trimmedText) ? Number(trimmedText.replace(",", ".")) : Number.NaN;
}

// Error of a line quantity, or undefined when valid.
export function getLineQtyError(qtyText: string, stockRow: StockRow): string | undefined {
  const qty = parseQty(qtyText);
  if (Number.isNaN(qty) || qty <= 0) return "Ilość musi być większa od zera";
  if (!stockRow.unitAllowsFraction && !Number.isInteger(qty)) return `Jednostka ${stockRow.unitSymbol} nie pozwala na ułamki`;
  if (roundQuantity(qty) !== qty) return "Maksymalnie 3 miejsca po przecinku";
  if (qty > stockRow.qtyAvailable) return `Przekracza dostępną ilość (${formatQuantity(stockRow.qtyAvailable)})`;
  return undefined;
}

// Lines with the item added, or its existing line incremented; a serialized item stays at 1.
export function addLoanLine(lines: LoanFormLine[], stockRow: StockRow): LoanFormLine[] {
  const existingLine = lines.find((line) => line.itemId === stockRow.itemId);
  if (!existingLine) return [...lines, { itemId: stockRow.itemId, qtyText: "1" }];
  if (stockRow.kind === "serializable") return lines;
  const existingQty = parseQty(existingLine.qtyText);
  const nextQtyText = String(roundQuantity((Number.isNaN(existingQty) ? 0 : existingQty) + 1));
  return lines.map((line) => (line === existingLine ? { ...line, qtyText: nextQtyText } : line));
}

// Line count, summed quantity and the shared unit, pieces when units differ.
export function getLoanTotals(lines: LoanFormLine[], stockRows: StockRow[]): LoanTotals {
  const unitSymbols = new Set(
    lines.map((line) => stockRows.find((stockRow) => stockRow.itemId === line.itemId)?.unitSymbol ?? MIXED_UNITS_LABEL),
  );
  const totalQty = lines.reduce((qtySum, line) => {
    const qty = parseQty(line.qtyText);
    return qtySum + (Number.isNaN(qty) ? 0 : qty);
  }, 0);
  return {
    lineCount: lines.length,
    totalQty: roundQuantity(totalQty),
    unitLabel: unitSymbols.size === 1 ? [...unitSymbols][0] : MIXED_UNITS_LABEL,
  };
}

// Error of the due date, or undefined when valid.
export function getDueDateError(dueDate: string, todayIsoDate: string): string | undefined {
  if (!dueDate) return "Podaj termin zwrotu";
  if (dueDate < todayIsoDate) return "Termin nie może być wcześniejszy niż dziś";
  return undefined;
}

// Item named by a 409 availability error, by its id in the body or its only line with a model name in the message.
export function getConflictItemId(error: unknown, lines: LoanFormLine[], stockRows: StockRow[]): number | undefined {
  if (!(error instanceof ApiError) || error.status !== 409) return undefined;
  const bodyItemId = (error.body as { itemId?: unknown } | undefined)?.itemId;
  if (typeof bodyItemId === "number" && lines.some((line) => line.itemId === bodyItemId)) return bodyItemId;
  const lineStockRows = lines.flatMap((line) => stockRows.filter((stockRow) => stockRow.itemId === line.itemId));
  const namedStockRows = lineStockRows.filter((stockRow) => stockRow.modelName && error.message.includes(stockRow.modelName));
  return namedStockRows.length === 1 ? namedStockRows[0].itemId : undefined;
}
