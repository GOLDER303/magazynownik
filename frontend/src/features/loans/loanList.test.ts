import { describe, expect, it } from "vitest";
import type { LoanSummary } from "./api";
import { filterLoans, getDocumentCountLabel, getLoanDisplayStatus, getLoanNumber } from "./loanList";

// Loan summary with defaults overridden by the given fields.
function createLoanSummary(fields: Partial<LoanSummary>): LoanSummary {
  return {
    id: 1,
    issuedBy: { id: 2, firstName: "Wanda", lastName: "Warehouse" },
    borrower: { id: 3, firstName: "Wade", lastName: "Worker", contactNumber: null },
    issuedAt: "2026-01-05T09:00:00",
    dueDate: "2026-12-20",
    settledAt: null,
    status: "open",
    remarks: null,
    lineCount: 1,
    openLineCount: 1,
    isOverdue: false,
    ...fields,
  };
}

describe("loanList", () => {
  it("numbers loans by issue year and padded id", () => {
    expect(getLoanNumber(createLoanSummary({ id: 7, issuedAt: "2026-03-01T10:00:00" }))).toBe("WYP/2026/0007");
  });

  it("derives overdue for unsettled loans past the due date only", () => {
    const today = "2026-12-18";
    expect(getLoanDisplayStatus(createLoanSummary({ dueDate: "2026-12-17" }), today)).toBe("overdue");
    expect(getLoanDisplayStatus(createLoanSummary({ dueDate: "2026-12-17", status: "partially_returned" }), today)).toBe("overdue");
    expect(getLoanDisplayStatus(createLoanSummary({ dueDate: "2026-12-18" }), today)).toBe("open");
    expect(getLoanDisplayStatus(createLoanSummary({ dueDate: null }), today)).toBe("open");
    expect(getLoanDisplayStatus(createLoanSummary({ dueDate: "2026-12-01", status: "settled" }), today)).toBe("settled");
    expect(getLoanDisplayStatus(createLoanSummary({ dueDate: "2026-12-01", status: "cancelled" }), today)).toBe("cancelled");
  });

  it("filters by worker name, loan number and display status", () => {
    const today = "2026-12-18";
    const loans = [
      createLoanSummary({ id: 1 }),
      createLoanSummary({ id: 2, borrower: { id: 4, firstName: "Jan", lastName: "Kowalski", contactNumber: null } }),
      createLoanSummary({ id: 3, dueDate: "2026-12-01" }),
    ];
    const getIds = (searchText: string, displayStatus: string) =>
      filterLoans(loans, { searchText, displayStatus: displayStatus as never }, today).map((loan) => loan.id);

    expect(getIds("kowal", "")).toEqual([2]);
    expect(getIds("wyp/2026/0003", "")).toEqual([3]);
    expect(getIds("", "overdue")).toEqual([3]);
    expect(getIds("", "open")).toEqual([1, 2]);
  });

  it("labels document counts with Polish plurals", () => {
    expect([0, 1, 2, 4, 5, 12, 22, 25].map(getDocumentCountLabel)).toEqual([
      "brak",
      "1 dokument",
      "2 dokumenty",
      "4 dokumenty",
      "5 dokumentów",
      "12 dokumentów",
      "22 dokumenty",
      "25 dokumentów",
    ]);
  });
});
