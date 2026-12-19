import type { LoanSummary } from "../loans/api";
import { getLoanNumber } from "../loans/loanList";
import type { StockRow } from "../stock/api";
import { getItemCode } from "../stock/stockList";

// Search text trimmed and lower-cased for comparison.
function normalizeSearchText(searchText: string): string {
  return searchText.trim().toLocaleLowerCase("pl-PL");
}

// Items whose code or serial number contains the text.
export function getMatchingItemIds(stockRows: StockRow[], itemText: string): number[] {
  const normalizedText = normalizeSearchText(itemText);
  return stockRows
    .filter(
      (stockRow) =>
        getItemCode(stockRow).toLocaleLowerCase("pl-PL").includes(normalizedText) ||
        (stockRow.serialNumber?.toLocaleLowerCase("pl-PL").includes(normalizedText) ?? false),
    )
    .map((stockRow) => stockRow.itemId);
}

// Loans whose document number contains the text, or whose id equals a bare number.
export function filterLoansByDocument<TLoan extends Pick<LoanSummary, "id" | "issuedAt">>(loans: TLoan[], documentText: string): TLoan[] {
  const normalizedText = normalizeSearchText(documentText);
  if (!normalizedText) return loans;
  if (/^\d+$/.test(normalizedText)) return loans.filter((loan) => loan.id === Number(normalizedText));
  return loans.filter((loan) => getLoanNumber(loan).toLocaleLowerCase("pl-PL").includes(normalizedText));
}
