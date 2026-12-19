import type { LoanLine } from "../loans/api";
import { formatQuantity } from "../shared/numberFormat";

const SUMMARY_LINE_LIMIT = 2;

// Short text of the loan lines, extra lines counted at the end.
export function getLinesSummary(loanLines: Pick<LoanLine, "modelName" | "qtyIssued" | "unitSymbol">[]): string {
  const shownLines = loanLines
    .slice(0, SUMMARY_LINE_LIMIT)
    .map((loanLine) => `${loanLine.modelName} ×${formatQuantity(loanLine.qtyIssued)} ${loanLine.unitSymbol}`);
  const hiddenLineCount = loanLines.length - shownLines.length;
  return hiddenLineCount > 0 ? `${shownLines.join(", ")} +${hiddenLineCount}` : shownLines.join(", ") || "—";
}
