import type { LoanSummary } from "../loans/api";
import { getLoanNumber } from "../loans/loanList";

// Search text trimmed and lower-cased for comparison.
function normalizeSearchText(searchText: string): string {
  return searchText.trim().toLocaleLowerCase("pl-PL");
}

// Loans whose document number contains the text, or whose id equals a bare number.
export function filterLoansByDocument<TLoan extends Pick<LoanSummary, "id" | "issuedAt">>(loans: TLoan[], documentText: string): TLoan[] {
  const normalizedText = normalizeSearchText(documentText);
  if (!normalizedText) return loans;
  if (/^\d+$/.test(normalizedText)) return loans.filter((loan) => loan.id === Number(normalizedText));
  return loans.filter((loan) => getLoanNumber(loan).toLocaleLowerCase("pl-PL").includes(normalizedText));
}
