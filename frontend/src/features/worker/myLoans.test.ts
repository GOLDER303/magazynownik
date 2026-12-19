import { describe, expect, it } from "vitest";
import { getLinesSummary } from "./myLoans";

const line = (modelName: string, qtyIssued: number) => ({ modelName, qtyIssued, unitSymbol: "pcs" });

describe("getLinesSummary", () => {
  it("joins up to two lines with quantities", () => {
    expect(getLinesSummary([line("Wiertarka", 1), line("Młotek", 2)])).toBe("Wiertarka ×1 pcs, Młotek ×2 pcs");
  });

  it("counts the lines that do not fit", () => {
    expect(getLinesSummary([line("A", 1), line("B", 1), line("C", 1), line("D", 1)])).toBe("A ×1 pcs, B ×1 pcs +2");
  });

  it("shows a dash without lines", () => {
    expect(getLinesSummary([])).toBe("—");
  });
});
