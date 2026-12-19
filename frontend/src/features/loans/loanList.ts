import type { LoanStatus, LoanSummary, ReturnCondition } from "./api";

export type LoanDisplayStatus = LoanStatus | "overdue";

export type LoanFilters = {
  searchText: string;
  displayStatus: LoanDisplayStatus | "";
};

export const LOAN_STATUS_LABELS: Record<LoanDisplayStatus, string> = {
  open: "Otwarte",
  partially_returned: "Częściowo zwrócone",
  settled: "Rozliczone",
  cancelled: "Anulowane",
  overdue: "Przeterminowane",
};

export const RETURN_CONDITION_LABELS: Record<ReturnCondition, string> = {
  ok: "Sprawny",
  damaged: "Uszkodzony",
  lost: "Zagubiony",
};

export const EMPTY_LOAN_FILTERS: LoanFilters = { searchText: "", displayStatus: "" };

const OUTSTANDING_LOAN_STATUSES = new Set<LoanStatus>(["open", "partially_returned"]);

// Document number WYP/{issue year}/{id padded to 4}.
export function getLoanNumber(loan: Pick<LoanSummary, "id" | "issuedAt">): string {
  return `WYP/${loan.issuedAt.slice(0, 4)}/${String(loan.id).padStart(4, "0")}`;
}

// Stored status, or overdue for an unsettled loan past its due date.
export function getLoanDisplayStatus(loan: LoanSummary, todayIsoDate: string): LoanDisplayStatus {
  const isOverdue = OUTSTANDING_LOAN_STATUSES.has(loan.status) && loan.dueDate !== null && loan.dueDate < todayIsoDate;
  return isOverdue ? "overdue" : loan.status;
}

// Loans matching the worker or document search and the display status.
export function filterLoans(loans: LoanSummary[], loanFilters: LoanFilters, todayIsoDate: string): LoanSummary[] {
  const searchText = loanFilters.searchText.trim().toLocaleLowerCase("pl-PL");
  return loans.filter((loan) => {
    const searchableText = `${loan.borrower.firstName} ${loan.borrower.lastName} ${getLoanNumber(loan)}`.toLocaleLowerCase("pl-PL");
    return (
      (!searchText || searchableText.includes(searchText)) &&
      (!loanFilters.displayStatus || getLoanDisplayStatus(loan, todayIsoDate) === loanFilters.displayStatus)
    );
  });
}

// Count of loan documents with the Polish plural form, "brak" for none.
export function getDocumentCountLabel(documentCount: number): string {
  if (documentCount === 0) return "brak";
  if (documentCount === 1) return "1 dokument";
  const lastDigit = documentCount % 10;
  const lastTwoDigits = documentCount % 100;
  const isFewForm = lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14);
  return `${documentCount} ${isFewForm ? "dokumenty" : "dokumentów"}`;
}
