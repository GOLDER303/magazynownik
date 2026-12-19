import { getLoanNumber } from "../loans/loanList";
import { formatDate } from "../shared/dateFormat";
import type { StockRow } from "../stock/api";
import type { StockStatus } from "../stock/stockList";

export type ModelAvailability = {
  itemModelId: number;
  modelName: string;
  categoryId: number;
  categoryName: string;
  kind: StockRow["kind"];
  unitSymbol: string;
  minQuantity: number | null;
  qtyTotal: number;
  qtyOnLoan: number;
  qtyAvailable: number;
  status: Extract<StockStatus, "available" | "onLoan" | "lowStock" | "outOfStock">;
};

export type CatalogTab = "tools" | "materials";

export type CatalogFilters = {
  searchText: string;
  categoryId: string;
  isOnlyAvailable: boolean;
  tab: CatalogTab;
};

export type CatalogSortKey = "name" | "availability";

// Rounds to the 3 decimals of a decimal(12,3) column.
function roundQuantity(quantity: number): number {
  return Math.round(quantity * 1000) / 1000;
}

// Same precedence as the warehouse: lent, then below minimum, then out of stock.
function getModelStatus(qtyAvailable: number, qtyOnLoan: number, minQuantity: number | null): ModelAvailability["status"] {
  if (qtyAvailable <= 0 && qtyOnLoan > 0) return "onLoan";
  if (minQuantity !== null && qtyAvailable < minQuantity) return "lowStock";
  return qtyAvailable <= 0 ? "outOfStock" : "available";
}

// Sums active stock rows per model into one availability entry.
export function getModelAvailabilities(stockRows: StockRow[]): ModelAvailability[] {
  const modelAvailabilityById = new Map<number, Omit<ModelAvailability, "status">>();
  stockRows
    .filter((stockRow) => stockRow.isActive)
    .forEach((stockRow) => {
      const storedModel = modelAvailabilityById.get(stockRow.itemModelId);
      modelAvailabilityById.set(stockRow.itemModelId, {
        itemModelId: stockRow.itemModelId,
        modelName: stockRow.modelName,
        categoryId: stockRow.categoryId,
        categoryName: stockRow.categoryName,
        kind: stockRow.kind,
        unitSymbol: stockRow.unitSymbol,
        minQuantity: stockRow.minQuantity,
        qtyTotal: roundQuantity((storedModel?.qtyTotal ?? 0) + stockRow.qtyTotal),
        qtyOnLoan: roundQuantity((storedModel?.qtyOnLoan ?? 0) + stockRow.qtyOnLoan),
        qtyAvailable: roundQuantity((storedModel?.qtyAvailable ?? 0) + stockRow.qtyAvailable),
      });
    });
  return [...modelAvailabilityById.values()].map((model) => ({
    ...model,
    status: getModelStatus(model.qtyAvailable, model.qtyOnLoan, model.minQuantity),
  }));
}

// Models of the tab matching the search text, category and availability toggle.
export function filterModelAvailabilities(models: ModelAvailability[], catalogFilters: CatalogFilters): ModelAvailability[] {
  const searchText = catalogFilters.searchText.trim().toLocaleLowerCase("pl-PL");
  return models.filter(
    (model) =>
      (catalogFilters.tab === "materials") === (model.kind === "consumable") &&
      (!searchText || model.modelName.toLocaleLowerCase("pl-PL").includes(searchText)) &&
      (!catalogFilters.categoryId || model.categoryId === Number(catalogFilters.categoryId)) &&
      (!catalogFilters.isOnlyAvailable || model.qtyAvailable > 0),
  );
}

// Models by name A-Z, or by available quantity from the most.
export function sortModelAvailabilities(models: ModelAvailability[], sortKey: CatalogSortKey): ModelAvailability[] {
  const polishCollator = new Intl.Collator("pl-PL", { sensitivity: "base" });
  return [...models].sort((leftModel, rightModel) =>
    sortKey === "name"
      ? polishCollator.compare(leftModel.modelName, rightModel.modelName)
      : rightModel.qtyAvailable - leftModel.qtyAvailable || polishCollator.compare(leftModel.modelName, rightModel.modelName),
  );
}

// Warning for the worker about overdue loans, empty when there are none.
export function getOverdueBannerText(overdueLoans: { id: number; issuedAt: string; dueDate: string | null }[]): string {
  if (overdueLoans.length === 0) return "";
  const returnHint = "Zgłoś się do magazynu.";
  if (overdueLoans.length === 1) {
    const [overdueLoan] = overdueLoans;
    return `Masz 1 przeterminowane wypożyczenie ${getLoanNumber(overdueLoan)} z terminem zwrotu ${formatDate(overdueLoan.dueDate)}. ${returnHint}`;
  }
  const lastDigit = overdueLoans.length % 10;
  const lastTwoDigits = overdueLoans.length % 100;
  const isFewForm = lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14);
  const loanLabel = isFewForm ? "przeterminowane wypożyczenia" : "przeterminowanych wypożyczeń";
  const loanList = overdueLoans.map((overdueLoan) => `${getLoanNumber(overdueLoan)} (termin ${formatDate(overdueLoan.dueDate)})`).join(", ");
  return `Masz ${overdueLoans.length} ${loanLabel}: ${loanList}. ${returnHint}`;
}
