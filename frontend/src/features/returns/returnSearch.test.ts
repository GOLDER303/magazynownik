import { describe, expect, it } from "vitest";
import type { LoanSummary } from "../loans/api";
import { filterLoansByDocument } from "./returnSearch";

const loans = [
  { id: 1, issuedAt: "2026-01-05T09:00:00" },
  { id: 12, issuedAt: "2026-03-01T09:00:00" },
] as LoanSummary[];

describe("filterLoansByDocument", () => {
  it("matches the document number or the bare id", () => {
    expect(filterLoansByDocument(loans, "wyp/2026/0012").map((loan) => loan.id)).toEqual([12]);
    expect(filterLoansByDocument(loans, "1").map((loan) => loan.id)).toEqual([1]);
    expect(filterLoansByDocument(loans, "").map((loan) => loan.id)).toEqual([1, 12]);
  });
});
