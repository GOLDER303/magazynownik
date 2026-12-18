import type { MockDb, MockItem } from "./db";
import { getSectionPlacement } from "./sectionRules";

type StockStore = Pick<
  MockDb,
  "items" | "itemModels" | "units" | "categories" | "sections" | "loans" | "loanLines" | "loanReturns"
>;

export type MockStockRow = {
  itemId: number;
  itemModelId: number;
  modelName: string;
  modelShortName: string;
  kind: "serializable" | "returnable" | "consumable";
  categoryId: number;
  categoryName: string;
  unitSymbol: string;
  unitAllowsFraction: boolean;
  minQuantity: number | null;
  serialNumber: string | null;
  sectionId: number;
  sectionName: string;
  sectionPath: string;
  qtyTotal: number;
  qtyOnLoan: number;
  qtyAvailable: number;
  isActive: boolean;
};

export type MockLowStockRow = {
  itemModelId: number;
  modelName: string;
  modelShortName: string;
  categoryName: string;
  unitSymbol: string;
  minQuantity: number;
  qtyTotal: number;
  qtyAvailable: number;
  qtyMissing: number;
};

const OUTSTANDING_LOAN_STATUSES = new Set(["open", "partially_returned"]);

// Rounds to the 3 decimals of a decimal(12,3) column.
function roundQuantity(quantity: number): number {
  return Math.round(quantity * 1000) / 1000;
}

// Quantity of the item issued in open or partially returned loans and not returned yet.
export function getOnLoanQty(store: StockStore, item: MockItem): number {
  const itemModel = store.itemModels.find((storedModel) => storedModel.id === item.itemModelId);
  if (itemModel?.kind === "consumable") return 0;
  const outstandingQty = store.loanLines
    .filter((loanLine) => loanLine.itemId === item.id)
    .filter((loanLine) => {
      const loanStatus = store.loans.find((loan) => loan.id === loanLine.loanId)?.status;
      return loanStatus !== undefined && OUTSTANDING_LOAN_STATUSES.has(loanStatus);
    })
    .reduce((qtySum, loanLine) => {
      const returnedQty = store.loanReturns
        .filter((loanReturn) => loanReturn.loanLineId === loanLine.id)
        .reduce((returnedSum, loanReturn) => returnedSum + loanReturn.qty, 0);
      return qtySum + loanLine.qtyIssued - returnedQty;
    }, 0);
  return roundQuantity(outstandingQty);
}

// Mirrors fn_get_item_available_qty: quantity minus the outstanding loans, consumables never reduced.
export function getAvailableQty(store: StockStore, itemId: number): number {
  const item = store.items.find((storedItem) => storedItem.id === itemId);
  if (!item) return 0;
  return roundQuantity(item.quantity - getOnLoanQty(store, item));
}

// Mirrors v_available_stock plus category, unit fraction, minimum and section path; withdrawn items only on request.
export function getStockRows(store: StockStore, { includeInactive }: { includeInactive: boolean }): MockStockRow[] {
  return store.items
    .filter((item) => includeInactive || item.isActive)
    .map((item) => {
      const itemModel = store.itemModels.find((storedModel) => storedModel.id === item.itemModelId);
      const unit = store.units.find((storedUnit) => storedUnit.id === itemModel?.unitId);
      const category = store.categories.find((storedCategory) => storedCategory.id === itemModel?.categoryId);
      const section = store.sections.find((storedSection) => storedSection.id === item.sectionId);
      const qtyOnLoan = getOnLoanQty(store, item);
      return {
        itemId: item.id,
        itemModelId: item.itemModelId,
        modelName: itemModel?.name ?? "",
        modelShortName: itemModel?.shortName ?? "",
        kind: itemModel?.kind ?? "returnable",
        categoryId: category?.id ?? 0,
        categoryName: category?.name ?? "",
        unitSymbol: unit?.symbol ?? "",
        unitAllowsFraction: unit?.allowsFraction ?? false,
        minQuantity: itemModel?.minQuantity ?? null,
        serialNumber: item.serialNumber,
        sectionId: item.sectionId,
        sectionName: section?.name ?? "",
        sectionPath: getSectionPlacement(store.sections, item.sectionId).path,
        qtyTotal: item.quantity,
        qtyOnLoan,
        qtyAvailable: roundQuantity(item.quantity - qtyOnLoan),
        isActive: item.isActive,
      };
    });
}

// Mirrors v_low_stock_alerts: active models with a minimum whose available sum over active items is below it.
export function getLowStock(store: StockStore): MockLowStockRow[] {
  const activeStockRows = getStockRows(store, { includeInactive: false });
  return store.itemModels.flatMap((itemModel) => {
    if (!itemModel.isActive || itemModel.minQuantity === null) return [];
    const modelRows = activeStockRows.filter((stockRow) => stockRow.itemModelId === itemModel.id);
    const qtyAvailable = roundQuantity(modelRows.reduce((qtySum, stockRow) => qtySum + stockRow.qtyAvailable, 0));
    if (qtyAvailable >= itemModel.minQuantity) return [];
    return [
      {
        itemModelId: itemModel.id,
        modelName: itemModel.name,
        modelShortName: itemModel.shortName,
        categoryName: store.categories.find((category) => category.id === itemModel.categoryId)?.name ?? "",
        unitSymbol: store.units.find((unit) => unit.id === itemModel.unitId)?.symbol ?? "",
        minQuantity: itemModel.minQuantity,
        qtyTotal: roundQuantity(modelRows.reduce((qtySum, stockRow) => qtySum + stockRow.qtyTotal, 0)),
        qtyAvailable,
        qtyMissing: roundQuantity(itemModel.minQuantity - qtyAvailable),
      },
    ];
  });
}
