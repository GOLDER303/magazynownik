import { describe, expect, it } from "vitest";
import type { LoanSummary } from "../loans/api";
import type { StockRow } from "../stock/api";
import { filterLoansByDocument, getMatchingItemIds } from "./returnSearch";

const stockRowDefaults = { kind: "returnable", serialNumber: null } as StockRow;
const stockRows: StockRow[] = [
  { ...stockRowDefaults, itemId: 1, kind: "serializable", serialNumber: "LT-2025-001" },
  { ...stockRowDefaults, itemId: 2 },
  { ...stockRowDefaults, itemId: 3, kind: "consumable" },
];

const loans = [
  { id: 1, issuedAt: "2026-01-05T09:00:00" },
  { id: 12, issuedAt: "2026-03-01T09:00:00" },
] as LoanSummary[];

describe("getMatchingItemIds", () => {
  it("matches the item code or serial number regardless of case", () => {
    expect(getMatchingItemIds(stockRows, "it-0002")).toEqual([2]);
    expect(getMatchingItemIds(stockRows, " MT-0003 ")).toEqual([3]);
    expect(getMatchingItemIds(stockRows, "lt-2025")).toEqual([1]);
    expect(getMatchingItemIds(stockRows, "XX")).toEqual([]);
  });
});

describe("filterLoansByDocument", () => {
  it("matches the document number or the bare id", () => {
    expect(filterLoansByDocument(loans, "wyp/2026/0012").map((loan) => loan.id)).toEqual([12]);
    expect(filterLoansByDocument(loans, "1").map((loan) => loan.id)).toEqual([1]);
    expect(filterLoansByDocument(loans, "").map((loan) => loan.id)).toEqual([1, 12]);
  });
});
