import { describe, expect, it } from "vitest";
import type { StockRow } from "./api";
import {
  EMPTY_STOCK_FILTERS,
  filterStockRows,
  formatSectionPath,
  getItemCode,
  getStockSortValue,
  getStockStats,
  getStockStatus,
  type StockFilters,
} from "./stockList";

// Stock row with sensible defaults.
function createStockRow(overrides: Partial<StockRow>): StockRow {
  return {
    itemId: 1,
    itemModelId: 1,
    modelName: "Laptop",
    modelShortName: "LAPTOP",
    kind: "serializable",
    categoryId: 1,
    categoryName: "Electronics",
    unitSymbol: "pcs",
    unitAllowsFraction: false,
    minQuantity: null,
    serialNumber: null,
    sectionId: 3,
    sectionName: "Shelf A1",
    sectionPath: "Main Warehouse > Room A > Shelf A1",
    qtyTotal: 1,
    qtyOnLoan: 0,
    qtyAvailable: 1,
    isActive: true,
    ...overrides,
  };
}

const CATEGORIES = [
  { id: 1, parentId: null },
  { id: 2, parentId: null },
  { id: 4, parentId: 2 },
];

const SECTIONS = [
  { id: 1, parentId: null },
  { id: 2, parentId: 1 },
  { id: 3, parentId: 2 },
  { id: 5, parentId: null },
];

const STOCK_ROWS = [
  createStockRow({ itemId: 1, modelName: "Laptop", serialNumber: "LT-2025-001", qtyAvailable: 0, qtyOnLoan: 1 }),
  createStockRow({ itemId: 2, itemModelId: 2, modelName: "Wiertarka Bosch", kind: "returnable", categoryId: 4, sectionId: 2, qtyTotal: 4, qtyAvailable: 3 }),
  createStockRow({ itemId: 13, itemModelId: 3, modelName: "Rękawice", kind: "consumable", categoryId: 2, sectionId: 5, qtyTotal: 3, qtyAvailable: 3 }),
  createStockRow({ itemId: 4, itemModelId: 4, modelName: "Młotek", kind: "returnable", isActive: false, serialNumber: "SN-1" }),
];

// Ids of the rows matching the filters merged onto the empty ones.
function getFilteredIds(filterOverrides: Partial<StockFilters>): number[] {
  return filterStockRows(STOCK_ROWS, { ...EMPTY_STOCK_FILTERS, ...filterOverrides }, { categories: CATEGORIES, sections: SECTIONS }).map(
    (stockRow) => stockRow.itemId,
  );
}

describe("getItemCode", () => {
  it("prefixes IT- for tools and MT- for consumables, padded to 4 digits", () => {
    expect(getItemCode(STOCK_ROWS[0])).toBe("IT-0001");
    expect(getItemCode(STOCK_ROWS[2])).toBe("MT-0013");
  });
});

describe("formatSectionPath", () => {
  it("joins the path with slashes", () => {
    expect(formatSectionPath("Main Warehouse > Room A > Shelf A1")).toBe("Main Warehouse / Room A / Shelf A1");
  });
});

describe("getStockStatus", () => {
  const lowStockModelIds = new Set([7]);

  it("is withdrawn for an inactive item", () => {
    expect(getStockStatus(createStockRow({ isActive: false, itemModelId: 7, qtyAvailable: 0, qtyOnLoan: 1 }), lowStockModelIds)).toBe("withdrawn");
  });

  it("is on loan when nothing is available and some is lent", () => {
    expect(getStockStatus(createStockRow({ itemModelId: 7, qtyAvailable: 0, qtyOnLoan: 1 }), lowStockModelIds)).toBe("onLoan");
  });

  it("is low stock when the model is below its minimum", () => {
    expect(getStockStatus(createStockRow({ itemModelId: 7, qtyAvailable: 2, qtyOnLoan: 1 }), lowStockModelIds)).toBe("lowStock");
  });

  it("is out of stock when nothing is left and nothing is lent", () => {
    expect(getStockStatus(createStockRow({ qtyTotal: 0, qtyAvailable: 0 }), lowStockModelIds)).toBe("outOfStock");
  });

  it("is available otherwise", () => {
    expect(getStockStatus(createStockRow({ qtyTotal: 4, qtyAvailable: 2, qtyOnLoan: 2 }), lowStockModelIds)).toBe("available");
  });
});

describe("filterStockRows", () => {
  it("hides withdrawn items unless they are asked for", () => {
    expect(getFilteredIds({})).toEqual([1, 2, 13]);
    expect(getFilteredIds({ isWithdrawnShown: true })).toEqual([1, 2, 13, 4]);
  });

  it("searches by model name, item code and serial number ignoring case", () => {
    expect(getFilteredIds({ searchText: "wiertarka" })).toEqual([2]);
    expect(getFilteredIds({ searchText: "mt-0013" })).toEqual([13]);
    expect(getFilteredIds({ searchText: "lt-2025" })).toEqual([1]);
  });

  it("filters by category including subcategories", () => {
    expect(getFilteredIds({ categoryId: "2" })).toEqual([2, 13]);
    expect(getFilteredIds({ categoryId: "4" })).toEqual([2]);
  });

  it("filters by section including subsections", () => {
    expect(getFilteredIds({ sectionId: "1" })).toEqual([1, 2]);
    expect(getFilteredIds({ sectionId: "3" })).toEqual([1]);
  });

  it("filters by kind and by availability, combining filters", () => {
    expect(getFilteredIds({ kind: "returnable" })).toEqual([2]);
    expect(getFilteredIds({ isOnlyAvailable: true })).toEqual([2, 13]);
    expect(getFilteredIds({ isOnlyAvailable: true, sectionId: "1" })).toEqual([2]);
  });
});

describe("getStockSortValue", () => {
  it("sorts by code, name, location, availability and status", () => {
    const lowStockModelIds = new Set<number>();
    expect(getStockSortValue(STOCK_ROWS[2], "code", lowStockModelIds)).toBe("MT-0013");
    expect(getStockSortValue(STOCK_ROWS[1], "name", lowStockModelIds)).toBe("Wiertarka Bosch");
    expect(getStockSortValue(STOCK_ROWS[0], "location", lowStockModelIds)).toBe("Main Warehouse > Room A > Shelf A1");
    expect(getStockSortValue(STOCK_ROWS[1], "available", lowStockModelIds)).toBe(3);
    expect(getStockSortValue(STOCK_ROWS[0], "serial", lowStockModelIds)).toBe("LT-2025-001");
    expect(getStockSortValue(STOCK_ROWS[1], "serial", lowStockModelIds)).toBe("");
    expect(getStockSortValue(STOCK_ROWS[1], "status", lowStockModelIds)).toBeLessThan(
      getStockSortValue(STOCK_ROWS[0], "status", lowStockModelIds) as number,
    );
  });
});

describe("getStockStats", () => {
  it("counts active items, available ones, lent ones and low models", () => {
    expect(getStockStats(STOCK_ROWS, 2)).toEqual({ itemCount: 3, availableCount: 2, onLoanCount: 1, lowStockCount: 2 });
  });
});
