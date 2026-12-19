import { ApiError } from "../../api/client";
import type { StockRow } from "../stock/api";
import type { ItemFieldErrors } from "./itemForm";

export const DUPLICATE_SERIAL_MESSAGE = "Ten numer seryjny już istnieje dla tego modelu";
export const DUPLICATE_STOCK_MESSAGE = "Ten model ma już stan w tej sekcji — edytuj istniejącą pozycję";
export const DUPLICATE_WITHDRAWN_STOCK_MESSAGE =
  "Ten model ma już w tej sekcji pozycję, która jest wycofana — przywróć ją (Pokaż wycofane)";
export const VERSION_CONFLICT_MESSAGE = "Dane zmienione przez innego użytkownika — odśwież";
export const VERSION_REFRESHED_MESSAGE = "Dane zostały odświeżone — sprawdź i zapisz ponownie";
export const QUANTITY_BELOW_LOAN_MESSAGE = "Ilość nie może być mniejsza niż wypożyczona";
export const ON_LOAN_WITHDRAW_MESSAGE = "Nie można wycofać przedmiotu, który jest wypożyczony";

type SavedItem = {
  itemId: number | undefined;
  itemModelId: number;
  sectionId: number;
  serialNumber: string | null;
};

export type ItemConflict = {
  fieldErrors: ItemFieldErrors;
  formMessage?: string;
};

// Whether the error is a 409 from the API.
function isConflictError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status === 409;
}

// Explains a 409 on item save, judged by the server message first and the other stock rows second.
export function getItemSaveConflict(error: unknown, savedItem: SavedItem, stockRows: StockRow[]): ItemConflict | undefined {
  if (!isConflictError(error)) return undefined;
  const serialConflict = { fieldErrors: { serialNumber: DUPLICATE_SERIAL_MESSAGE } };
  const hasWithdrawnStockRow = stockRows.some(
    (stockRow) =>
      stockRow.itemId !== savedItem.itemId &&
      stockRow.itemModelId === savedItem.itemModelId &&
      stockRow.sectionId === savedItem.sectionId &&
      stockRow.serialNumber === null &&
      !stockRow.isActive,
  );
  const stockConflict = {
    fieldErrors: {},
    formMessage: hasWithdrawnStockRow ? DUPLICATE_WITHDRAWN_STOCK_MESSAGE : DUPLICATE_STOCK_MESSAGE,
  };
  const versionConflict = { fieldErrors: {}, formMessage: VERSION_CONFLICT_MESSAGE };
  if (/serial/i.test(error.message)) return serialConflict;
  if (/loan|wypożycz/i.test(error.message)) return { fieldErrors: { quantity: QUANTITY_BELOW_LOAN_MESSAGE } };
  if (/section|stock/i.test(error.message)) return stockConflict;
  if (/modified|version/i.test(error.message)) return versionConflict;

  const otherModelRows = stockRows.filter(
    (stockRow) => stockRow.itemId !== savedItem.itemId && stockRow.itemModelId === savedItem.itemModelId,
  );
  if (savedItem.serialNumber !== null && otherModelRows.some((stockRow) => stockRow.serialNumber === savedItem.serialNumber)) {
    return serialConflict;
  }
  if (savedItem.serialNumber === null && otherModelRows.some((stockRow) => stockRow.serialNumber === null && stockRow.sectionId === savedItem.sectionId)) {
    return stockConflict;
  }
  if (savedItem.itemId !== undefined) return versionConflict;
  return savedItem.serialNumber !== null ? serialConflict : stockConflict;
}

// Explains a 409 on withdraw: the item is on loan or was changed meanwhile.
export function getWithdrawConflictMessage(error: unknown, stockRow: StockRow): string | undefined {
  if (!isConflictError(error)) return undefined;
  if (/loan|wypożycz/i.test(error.message)) return ON_LOAN_WITHDRAW_MESSAGE;
  if (/modified|version/i.test(error.message)) return VERSION_CONFLICT_MESSAGE;
  return stockRow.qtyOnLoan > 0 ? ON_LOAN_WITHDRAW_MESSAGE : VERSION_CONFLICT_MESSAGE;
}
