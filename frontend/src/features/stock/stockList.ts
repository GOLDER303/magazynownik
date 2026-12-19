import type { ItemKind } from "../../api/types";
import { getSubtreeIds, type TreeRecord } from "../shared/tree";
import type { StockRow } from "./api";

export type StockFilters = {
  searchText: string;
  categoryId: string;
  kind: ItemKind | "";
  sectionId: string;
  isOnlyAvailable: boolean;
  isWithdrawnShown: boolean;
};

export type StockStatus = "available" | "onLoan" | "lowStock" | "outOfStock" | "withdrawn";

export type StockSortKey = "code" | "name" | "kind" | "serial" | "location" | "available" | "status";

export type StockStats = {
  itemCount: number;
  availableCount: number;
  onLoanCount: number;
  lowStockCount: number;
};

type StockTrees = {
  categories: TreeRecord[];
  sections: TreeRecord[];
};

export const EMPTY_STOCK_FILTERS: StockFilters = {
  searchText: "",
  categoryId: "",
  kind: "",
  sectionId: "",
  isOnlyAvailable: false,
  isWithdrawnShown: false,
};

const STATUS_SORT_ORDER: StockStatus[] = ["available", "lowStock", "onLoan", "outOfStock", "withdrawn"];

// Display code: IT- for tools and returnables, MT- for consumables, id padded to 4 digits.
export function getItemCode(stockRow: Pick<StockRow, "itemId" | "kind">): string {
  const codePrefix = stockRow.kind === "consumable" ? "MT" : "IT";
  return `${codePrefix}-${String(stockRow.itemId).padStart(4, "0")}`;
}

// Section path with slashes between levels.
export function formatSectionPath(sectionPath: string): string {
  return sectionPath.split(" > ").join(" / ");
}

// Status of one stock row; withdrawn wins over lent, lent over a model below its minimum.
export function getStockStatus(stockRow: StockRow, lowStockModelIds: Set<number>): StockStatus {
  if (!stockRow.isActive) return "withdrawn";
  if (stockRow.qtyAvailable <= 0 && stockRow.qtyOnLoan > 0) return "onLoan";
  if (lowStockModelIds.has(stockRow.itemModelId)) return "lowStock";
  if (stockRow.qtyAvailable <= 0) return "outOfStock";
  return "available";
}

// Rows matching the search text, category and section subtrees, kind, availability and withdrawn toggle.
export function filterStockRows(stockRows: StockRow[], stockFilters: StockFilters, stockTrees: StockTrees): StockRow[] {
  const searchText = stockFilters.searchText.trim().toLocaleLowerCase("pl-PL");
  const categoryIds = stockFilters.categoryId ? getSubtreeIds(stockTrees.categories, Number(stockFilters.categoryId)) : undefined;
  const sectionIds = stockFilters.sectionId ? getSubtreeIds(stockTrees.sections, Number(stockFilters.sectionId)) : undefined;
  return stockRows.filter((stockRow) => {
    const searchableText = `${stockRow.modelName} ${getItemCode(stockRow)} ${stockRow.serialNumber ?? ""}`.toLocaleLowerCase("pl-PL");
    return (
      (stockFilters.isWithdrawnShown || stockRow.isActive) &&
      (!searchText || searchableText.includes(searchText)) &&
      (!categoryIds || categoryIds.has(stockRow.categoryId)) &&
      (!sectionIds || sectionIds.has(stockRow.sectionId)) &&
      (!stockFilters.kind || stockRow.kind === stockFilters.kind) &&
      (!stockFilters.isOnlyAvailable || stockRow.qtyAvailable > 0)
    );
  });
}

// Value a catalog column sorts by.
export function getStockSortValue(stockRow: StockRow, sortKey: StockSortKey, lowStockModelIds: Set<number>): string | number {
  switch (sortKey) {
    case "code":
      return getItemCode(stockRow);
    case "name":
      return stockRow.modelName;
    case "kind":
      return stockRow.kind;
    case "serial":
      return stockRow.serialNumber ?? "";
    case "location":
      return stockRow.sectionPath;
    case "available":
      return stockRow.qtyAvailable;
    case "status":
      return STATUS_SORT_ORDER.indexOf(getStockStatus(stockRow, lowStockModelIds));
  }
}

// Counts shown in the stat cards; withdrawn items are left out.
export function getStockStats(stockRows: StockRow[], lowStockCount: number): StockStats {
  const activeRows = stockRows.filter((stockRow) => stockRow.isActive);
  return {
    itemCount: activeRows.length,
    availableCount: activeRows.filter((stockRow) => stockRow.qtyAvailable > 0).length,
    onLoanCount: activeRows.filter((stockRow) => stockRow.qtyOnLoan > 0).length,
    lowStockCount,
  };
}
