import { describe, expect, it } from "vitest";
import type { StockRow } from "../stock/api";
import {
  filterModelAvailabilities,
  getModelAvailabilities,
  getOverdueBannerText,
  sortModelAvailabilities,
  type ModelAvailability,
} from "./workerCatalog";

function createStockRow(overrides: Partial<StockRow>): StockRow {
  return {
    itemId: 1,
    itemModelId: 1,
    modelName: "Wiertarka",
    modelShortName: "W",
    kind: "returnable",
    categoryId: 1,
    categoryName: "Narzędzia",
    unitSymbol: "pcs",
    unitAllowsFraction: false,
    minQuantity: null,
    serialNumber: null,
    sectionId: 1,
    sectionName: "A",
    sectionPath: "A",
    qtyTotal: 3,
    qtyOnLoan: 1,
    qtyAvailable: 2,
    isActive: true,
    ...overrides,
  };
}

describe("getModelAvailabilities", () => {
  it("sums quantities over the items of one model and skips withdrawn items", () => {
    const stockRows = [
      createStockRow({ itemId: 1, qtyTotal: 3, qtyOnLoan: 1, qtyAvailable: 2 }),
      createStockRow({ itemId: 2, qtyTotal: 2, qtyOnLoan: 0, qtyAvailable: 2 }),
      createStockRow({ itemId: 3, qtyTotal: 5, qtyOnLoan: 0, qtyAvailable: 5, isActive: false }),
    ];

    expect(getModelAvailabilities(stockRows)).toEqual([
      expect.objectContaining({ itemModelId: 1, qtyAvailable: 4, qtyOnLoan: 1, qtyTotal: 5, status: "available" }),
    ]);
  });

  it.each([
    ["available", { qtyAvailable: 2, qtyOnLoan: 0, minQuantity: 1 }],
    ["lowStock", { qtyAvailable: 2, qtyOnLoan: 0, minQuantity: 3 }],
    ["onLoan", { qtyAvailable: 0, qtyOnLoan: 2, minQuantity: 3 }],
    ["lowStock", { qtyAvailable: 0, qtyOnLoan: 0, minQuantity: 5 }],
    ["outOfStock", { qtyAvailable: 0, qtyOnLoan: 0, minQuantity: null }],
  ] as const)("gives status %s", (expectedStatus, overrides) => {
    const [modelAvailability] = getModelAvailabilities([createStockRow(overrides)]);

    expect(modelAvailability.status).toBe(expectedStatus);
  });
});

describe("filter and sort", () => {
  const models = getModelAvailabilities([
    createStockRow({ itemModelId: 1, modelName: "Wiertarka", categoryId: 1, qtyAvailable: 0, qtyOnLoan: 1 }),
    createStockRow({ itemId: 2, itemModelId: 2, modelName: "Młotek", categoryId: 2, qtyAvailable: 4 }),
    createStockRow({ itemId: 3, itemModelId: 3, modelName: "Wkręty", kind: "consumable", categoryId: 1, qtyAvailable: 9 }),
  ]);
  const names = (modelList: ModelAvailability[]) => modelList.map((model) => model.modelName);

  it("splits tools and materials by tab", () => {
    const filters = { searchText: "", categoryId: "", isOnlyAvailable: false };
    expect(names(filterModelAvailabilities(models, { ...filters, tab: "tools" }))).toEqual(["Wiertarka", "Młotek"]);
    expect(names(filterModelAvailabilities(models, { ...filters, tab: "materials" }))).toEqual(["Wkręty"]);
  });

  it("filters by search text, category and availability", () => {
    const baseFilters = { searchText: "", categoryId: "", isOnlyAvailable: false, tab: "tools" as const };
    expect(names(filterModelAvailabilities(models, { ...baseFilters, searchText: "mło" }))).toEqual(["Młotek"]);
    expect(names(filterModelAvailabilities(models, { ...baseFilters, categoryId: "1" }))).toEqual(["Wiertarka"]);
    expect(names(filterModelAvailabilities(models, { ...baseFilters, isOnlyAvailable: true }))).toEqual(["Młotek"]);
  });

  it("sorts by name or by availability descending", () => {
    expect(names(sortModelAvailabilities(models, "name"))).toEqual(["Młotek", "Wiertarka", "Wkręty"]);
    expect(names(sortModelAvailabilities(models, "availability"))).toEqual(["Wkręty", "Młotek", "Wiertarka"]);
  });
});

describe("getOverdueBannerText", () => {
  const loan = (id: number, dueDate: string) => ({ id, issuedAt: "2026-01-05T09:00:00", dueDate });

  it("is empty without overdue loans", () => {
    expect(getOverdueBannerText([])).toBe("");
  });

  it("names the single loan and its due date", () => {
    expect(getOverdueBannerText([loan(1, "2026-01-12")])).toBe(
      "Masz 1 przeterminowane wypożyczenie WYP/2026/0001 z terminem zwrotu 12.01.2026. Zgłoś się do magazynu.",
    );
  });

  it("uses Polish plural forms for several loans", () => {
    expect(getOverdueBannerText([loan(1, "2026-01-12"), loan(2, "2026-01-13")])).toBe(
      "Masz 2 przeterminowane wypożyczenia: WYP/2026/0001 (termin 12.01.2026), WYP/2026/0002 (termin 13.01.2026). Zgłoś się do magazynu.",
    );
    expect(getOverdueBannerText(Array.from({ length: 5 }, (_, index) => loan(index + 1, "2026-01-12")))).toContain(
      "Masz 5 przeterminowanych wypożyczeń:",
    );
  });
});
