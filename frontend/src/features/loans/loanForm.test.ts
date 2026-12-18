import { describe, expect, it } from "vitest";
import { ApiError } from "../../api/client";
import type { StockRow } from "../stock/api";
import {
  addLoanLine,
  getConflictItemId,
  getDueDateError,
  getLineQtyError,
  getLoanTotals,
  parseQty,
  type LoanFormLine,
} from "./loanForm";

// Stock row with defaults overridden by the given fields.
function createStockRow(fields: Partial<StockRow>): StockRow {
  return {
    itemId: 2,
    itemModelId: 2,
    modelName: "Cordless Drill",
    modelShortName: "DRILL",
    kind: "returnable",
    categoryId: 2,
    categoryName: "Tools",
    unitSymbol: "pcs",
    unitAllowsFraction: false,
    minQuantity: 1,
    serialNumber: null,
    sectionId: 3,
    sectionName: "Shelf A1",
    sectionPath: "Main Warehouse > Room A > Shelf A1",
    qtyTotal: 4,
    qtyOnLoan: 1,
    qtyAvailable: 3,
    isActive: true,
    ...fields,
  };
}

const drillRow = createStockRow({});
const laptopRow = createStockRow({ itemId: 1, modelName: "Laptop", kind: "serializable", serialNumber: "LT-1", qtyAvailable: 1 });
const cableRow = createStockRow({ itemId: 5, modelName: "Kabel", unitSymbol: "kg", unitAllowsFraction: true, qtyAvailable: 2.5 });
const glovesRow = createStockRow({ itemId: 3, modelName: "Work Gloves", kind: "consumable", unitSymbol: "box", qtyAvailable: 3 });

describe("loanForm", () => {
  it("parses quantities with a decimal comma", () => {
    expect(parseQty("1,5")).toBe(1.5);
    expect(parseQty(" 2 ")).toBe(2);
    expect(Number.isNaN(parseQty(""))).toBe(true);
    expect(Number.isNaN(parseQty("1a"))).toBe(true);
  });

  it("checks a line quantity against positivity, unit fractions and availability", () => {
    expect(getLineQtyError("2", drillRow)).toBeUndefined();
    expect(getLineQtyError("0", drillRow)).toBe("Ilość musi być większa od zera");
    expect(getLineQtyError("", drillRow)).toBe("Ilość musi być większa od zera");
    expect(getLineQtyError("1,5", drillRow)).toBe("Jednostka pcs nie pozwala na ułamki");
    expect(getLineQtyError("4", drillRow)).toBe("Przekracza dostępną ilość (3)");
    expect(getLineQtyError("2,5", cableRow)).toBeUndefined();
    expect(getLineQtyError("1,2345", cableRow)).toBe("Maksymalnie 3 miejsca po przecinku");
  });

  it("adds a new line with quantity 1 or increments the existing one", () => {
    const firstLines = addLoanLine([], drillRow);
    expect(firstLines).toEqual([{ itemId: 2, qtyText: "1" }]);
    expect(addLoanLine(firstLines, drillRow)).toEqual([{ itemId: 2, qtyText: "2" }]);
    const laptopLines = addLoanLine([], laptopRow);
    expect(addLoanLine(laptopLines, laptopRow)).toEqual([{ itemId: 1, qtyText: "1" }]);
  });

  it("totals lines with the shared unit, pieces when units differ", () => {
    const sameUnitLines: LoanFormLine[] = [
      { itemId: 2, qtyText: "2" },
      { itemId: 1, qtyText: "1" },
    ];
    expect(getLoanTotals(sameUnitLines, [drillRow, laptopRow])).toEqual({ lineCount: 2, totalQty: 3, unitLabel: "pcs" });
    expect(getLoanTotals([...sameUnitLines, { itemId: 3, qtyText: "1" }], [drillRow, laptopRow, glovesRow])).toEqual({
      lineCount: 3,
      totalQty: 4,
      unitLabel: "szt.",
    });
  });

  it("requires a due date not before today", () => {
    expect(getDueDateError("", "2026-12-18")).toBe("Podaj termin zwrotu");
    expect(getDueDateError("2026-12-17", "2026-12-18")).toBe("Termin nie może być wcześniejszy niż dziś");
    expect(getDueDateError("2026-12-18", "2026-12-18")).toBeUndefined();
  });

  it("finds the item of an availability conflict by id, then by model name", () => {
    const lines: LoanFormLine[] = [
      { itemId: 2, qtyText: "2" },
      { itemId: 3, qtyText: "1" },
    ];
    const stockRows = [drillRow, glovesRow];
    const idConflict = new ApiError(409, "x", { itemId: 3 });
    const nameConflict = new ApiError(409, "Niewystarczająca dostępność: Cordless Drill (dostępne: 1)", {});
    const unknownConflict = new ApiError(409, "", {});

    expect(getConflictItemId(idConflict, lines, stockRows)).toBe(3);
    expect(getConflictItemId(nameConflict, lines, stockRows)).toBe(2);
    expect(getConflictItemId(unknownConflict, lines, stockRows)).toBeUndefined();
    expect(getConflictItemId(new ApiError(400, "Cordless Drill", {}), lines, stockRows)).toBeUndefined();
  });

  it("returns no row for a model-name conflict when several lines share the model", () => {
    const lines: LoanFormLine[] = [
      { itemId: 2, qtyText: "1" },
      { itemId: 5, qtyText: "1" },
    ];
    const secondDrillRow = createStockRow({ itemId: 5, serialNumber: "D-2" });
    const nameConflict = new ApiError(409, "Niewystarczająca dostępność: Cordless Drill (dostępne: 1)", {});

    expect(getConflictItemId(nameConflict, lines, [drillRow, secondDrillRow])).toBeUndefined();
    expect(getConflictItemId(new ApiError(409, "x", { itemId: 5 }), lines, [drillRow, secondDrillRow])).toBe(5);
  });
});
