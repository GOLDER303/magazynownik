import { formatQuantity } from "../shared/numberFormat";
import { parseQty } from "../loans/loanForm";
import type { LoanLine, LoanReturnRequest, ReturnCondition } from "../loans/api";

export type ReturnFormLine = {
  qtyText: string;
  condition: ReturnCondition;
  comment: string;
};

// Form state of each line, keyed by loan line id; missing lines are untouched.
export type ReturnFormLines = Record<number, ReturnFormLine>;

export type ReturnResult = "accept" | "service" | "loss";

export const EMPTY_RETURN_FORM_LINE: ReturnFormLine = { qtyText: "0", condition: "ok", comment: "" };

const RESULTS_BY_CONDITION: Record<ReturnCondition, ReturnResult> = { ok: "accept", damaged: "service", lost: "loss" };

// Rounds to the 3 decimals of a decimal(12,3) column.
function roundQuantity(quantity: number): number {
  return Math.round(quantity * 1000) / 1000;
}

// Returned quantity of a form line, zero when empty or not a number.
function getReturnQty(formLine: ReturnFormLine): number {
  if (!formLine.qtyText.trim()) return 0;
  const qty = parseQty(formLine.qtyText);
  return Number.isNaN(qty) ? 0 : qty;
}

// Form state of a line, the empty one when untouched.
export function getFormLine(formLines: ReturnFormLines, loanLineId: number): ReturnFormLine {
  return formLines[loanLineId] ?? EMPTY_RETURN_FORM_LINE;
}

// Lines that can still be returned; consumables never are.
export function getReturnableLines(loanLines: LoanLine[]): LoanLine[] {
  return loanLines.filter((loanLine) => loanLine.kind !== "consumable" && loanLine.qtyOutstanding > 0);
}

// Error of a returned quantity, or undefined when valid; empty means zero.
export function getReturnQtyError(qtyText: string, loanLine: LoanLine): string | undefined {
  if (!qtyText.trim()) return undefined;
  const qty = parseQty(qtyText);
  const outstandingText = formatQuantity(loanLine.qtyOutstanding);
  if (Number.isNaN(qty)) return `Podaj ilość od 0 do ${outstandingText}`;
  if (!loanLine.unitAllowsFraction && !Number.isInteger(qty)) return `Jednostka ${loanLine.unitSymbol} nie pozwala na ułamki`;
  if (roundQuantity(qty) !== qty) return "Maksymalnie 3 miejsca po przecinku";
  if (qty > loanLine.qtyOutstanding) return `Maksymalnie ${outstandingText} (pozostało)`;
  return undefined;
}

// What happens to the returned pieces, or null when nothing is returned.
export function getReturnResult(formLine: ReturnFormLine): ReturnResult | null {
  return getReturnQty(formLine) > 0 ? RESULTS_BY_CONDITION[formLine.condition] : null;
}

// Error of the defect description, required for a damaged or lost return.
export function getReturnCommentError(formLine: ReturnFormLine): string | undefined {
  const isDefect = formLine.condition !== "ok" && getReturnQty(formLine) > 0;
  return isDefect && !formLine.comment.trim() ? "Opisz usterkę" : undefined;
}

// Returnable lines with a quantity to return now.
function getReturnedLines(loanLines: LoanLine[], formLines: ReturnFormLines): LoanLine[] {
  return getReturnableLines(loanLines).filter((loanLine) => getReturnQty(getFormLine(formLines, loanLine.id)) > 0);
}

// Number of lines returned now.
export function getReturnedLineCount(loanLines: LoanLine[], formLines: ReturnFormLines): number {
  return getReturnedLines(loanLines, formLines).length;
}

// Loan status after the return: settled when nothing returnable stays outstanding.
export function getPredictedLoanStatus(loanLines: LoanLine[], formLines: ReturnFormLines): "partially_returned" | "settled" {
  const isEverythingReturned = getReturnableLines(loanLines).every(
    (loanLine) => roundQuantity(loanLine.qtyOutstanding - getReturnQty(getFormLine(formLines, loanLine.id))) <= 0,
  );
  return isEverythingReturned ? "settled" : "partially_returned";
}

// Whether some quantity is returned and every line is valid.
export function canSubmitReturn(loanLines: LoanLine[], formLines: ReturnFormLines): boolean {
  const hasErrors = getReturnableLines(loanLines).some((loanLine) => {
    const formLine = getFormLine(formLines, loanLine.id);
    return getReturnQtyError(formLine.qtyText, loanLine) !== undefined || getReturnCommentError(formLine) !== undefined;
  });
  return !hasErrors && getReturnedLineCount(loanLines, formLines) > 0;
}

// Request body with only the lines returned now.
export function getReturnRequest(loanLines: LoanLine[], formLines: ReturnFormLines): LoanReturnRequest {
  return {
    returns: getReturnedLines(loanLines, formLines).map((loanLine) => {
      const formLine = getFormLine(formLines, loanLine.id);
      const comment = formLine.comment.trim();
      return {
        loanLineId: loanLine.id,
        qty: getReturnQty(formLine),
        condition: formLine.condition,
        ...(comment && formLine.condition !== "ok" ? { comment } : {}),
      };
    }),
  };
}

export const RETURN_RESULT_LABELS: Record<ReturnResult, string> = {
  accept: "Do przyjęcia",
  service: "Do serwisu",
  loss: "Strata",
};

// Lines returned now as damaged or lost; each needs a defect description.
export function getDefectLines(loanLines: LoanLine[], formLines: ReturnFormLines): LoanLine[] {
  return getReturnedLines(loanLines, formLines).filter((loanLine) => getFormLine(formLines, loanLine.id).condition !== "ok");
}
