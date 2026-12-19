import { beforeEach, describe, expect, it } from "vitest";
import { db, resetDb } from "./db";
import { getAvailableQty, getLowStock, getStockRows } from "./stockRules";

beforeEach(() => resetDb());

describe("getAvailableQty", () => {
  it("subtracts the outstanding quantity of open and partially returned loans", () => {
    expect(getAvailableQty(db, 1)).toBe(0);
    expect(getAvailableQty(db, 2)).toBe(3);
  });

  it("ignores loans of consumables", () => {
    db.loanLines.push({ id: 3, loanId: 2, itemId: 3, qtyIssued: 2 });

    expect(getAvailableQty(db, 3)).toBe(3);
  });

  it("excludes settled and cancelled loans", () => {
    db.loans[1].status = "settled";
    db.loans[0].status = "cancelled";

    expect(getAvailableQty(db, 1)).toBe(1);
    expect(getAvailableQty(db, 2)).toBe(4);
  });

  it("adds up several partial returns", () => {
    db.loanReturns.push({ ...db.loanReturns[0], id: 2, qty: 0.5 });

    expect(getAvailableQty(db, 2)).toBe(3.5);
  });
});

describe("getStockRows", () => {
  it("lists active items with model, category, unit, section path and quantities", () => {
    const stockRows = getStockRows(db, { includeInactive: false });

    expect(stockRows).toHaveLength(3);
    expect(stockRows[0]).toEqual({
      itemId: 1,
      itemModelId: 1,
      modelName: "Laptop",
      modelShortName: "LAPTOP",
      kind: "serializable",
      categoryId: 1,
      categoryName: "Electronics",
      unitSymbol: "pcs",
      unitAllowsFraction: false,
      minQuantity: 2,
      serialNumber: "LT-2025-001",
      sectionId: 3,
      sectionName: "Shelf A1",
      sectionPath: "Main Warehouse > Room A > Shelf A1",
      qtyTotal: 1,
      qtyOnLoan: 1,
      qtyAvailable: 0,
      isActive: true,
    });
    expect(stockRows[1]).toMatchObject({ itemId: 2, qtyTotal: 4, qtyOnLoan: 1, qtyAvailable: 3 });
  });

  it("hides withdrawn items unless asked for them", () => {
    db.items[2].isActive = false;

    expect(getStockRows(db, { includeInactive: false }).map((stockRow) => stockRow.itemId)).toEqual([1, 2]);
    expect(getStockRows(db, { includeInactive: true }).map((stockRow) => stockRow.itemId)).toEqual([1, 2, 3]);
  });
});

describe("getLowStock", () => {
  it("lists active models whose available sum is below the minimum", () => {
    expect(getLowStock(db)).toEqual([
      {
        itemModelId: 1,
        modelName: "Laptop",
        modelShortName: "LAPTOP",
        categoryName: "Electronics",
        unitSymbol: "pcs",
        minQuantity: 2,
        qtyTotal: 1,
        qtyAvailable: 0,
        qtyMissing: 2,
      },
      expect.objectContaining({ itemModelId: 3, qtyAvailable: 3, qtyMissing: 2 }),
    ]);
  });

  it("includes models without items and skips inactive models or ones without a minimum", () => {
    db.itemModels.push({ ...db.itemModels[1], id: 4, name: "Saw", shortName: "SAW", minQuantity: 1 });
    db.itemModels.push({ ...db.itemModels[1], id: 5, name: "Hammer", shortName: "HAMMER", minQuantity: null });
    db.itemModels[0].isActive = false;

    expect(getLowStock(db).map((lowRow) => [lowRow.itemModelId, lowRow.qtyAvailable])).toEqual([
      [3, 3],
      [4, 0],
    ]);
  });

  it("reacts to new loans", () => {
    db.loanLines.push({ id: 3, loanId: 2, itemId: 2, qtyIssued: 3 });

    expect(getLowStock(db).map((lowRow) => lowRow.itemModelId)).toEqual([1, 2, 3]);
  });

  it("ignores withdrawn items", () => {
    db.items[1].isActive = false;

    expect(getLowStock(db).map((lowRow) => lowRow.itemModelId)).toEqual([1, 2, 3]);
  });
});
