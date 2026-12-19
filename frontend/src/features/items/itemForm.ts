import type { ItemKind } from "../../api/types";
import { formatQuantity } from "../shared/numberFormat";
import type { ItemCreateRequest, ItemResponse, ItemUpdateRequest } from "./api";

export type ItemFormValues = {
  itemModelId: string;
  sectionId: string;
  serialNumber: string;
  quantity: string;
};

export type ItemFieldErrors = Partial<Record<keyof ItemFormValues, string>>;

// What the chosen model fixes about an item: its kind and whether its unit allows fractions.
export type ItemModelRules = {
  kind: ItemKind;
  unitSymbol: string;
  allowsFraction: boolean;
};

export type ItemFormRules = {
  isSerialShown: boolean;
  isSerialRequired: boolean;
  isQuantityLocked: boolean;
};

export const EMPTY_ITEM_VALUES: ItemFormValues = { itemModelId: "", sectionId: "", serialNumber: "", quantity: "" };

// Serial and quantity rules of a model kind.
export function getItemFormRules(kind: ItemKind): ItemFormRules {
  return {
    isSerialShown: kind !== "consumable",
    isSerialRequired: kind === "serializable",
    isQuantityLocked: kind === "serializable",
  };
}

// Form values prefilled from a stored item.
export function getItemFormValues(item: ItemResponse): ItemFormValues {
  return {
    itemModelId: String(item.itemModelId),
    sectionId: String(item.sectionId),
    serialNumber: item.serialNumber ?? "",
    quantity: formatQuantity(item.quantity).replace(/\s/g, ""),
  };
}

// Quantity text with a dot as the decimal separator.
function normalizeQuantityText(quantityText: string): string {
  return quantityText.trim().replace(",", ".");
}

// Error of the quantity field, or undefined when it is valid.
function getQuantityError(
  quantityText: string,
  modelRules: ItemModelRules,
  isNewItem: boolean,
  qtyOnLoan: number,
): string | undefined {
  const normalizedText = normalizeQuantityText(quantityText);
  if (!normalizedText) return "Podaj ilość";
  if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(normalizedText)) return "Ilość musi być liczbą";
  const quantity = Number(normalizedText);
  if (quantity < 0) return "Ilość nie może być ujemna";
  if (isNewItem && quantity === 0) return "Ilość musi być większa od zera";
  if (/^\d{10,}/.test(normalizedText)) return "Ilość: maksymalnie 9 cyfr przed przecinkiem";
  if (!modelRules.allowsFraction && !Number.isInteger(quantity)) return `Jednostka ${modelRules.unitSymbol} nie dopuszcza ułamków`;
  if (/\.\d{4,}$/.test(normalizedText)) return "Ilość: maksymalnie 3 miejsca po przecinku";
  if (!isNewItem && quantity < qtyOnLoan) return `Ilość nie może być mniejsza niż wypożyczona (${formatQuantity(qtyOnLoan)})`;
  return undefined;
}

// Field errors of an item form; model rules are undefined until a model is chosen, qtyOnLoan only matters when editing.
export function validateItemValues(
  itemValues: ItemFormValues,
  modelRules: ItemModelRules | undefined,
  isNewItem: boolean,
  qtyOnLoan = 0,
): ItemFieldErrors {
  const fieldErrors: ItemFieldErrors = {};
  if (!itemValues.itemModelId) fieldErrors.itemModelId = "Wybierz model";
  if (!itemValues.sectionId) fieldErrors.sectionId = "Wybierz sekcję";
  if (!modelRules) return fieldErrors;
  const formRules = getItemFormRules(modelRules.kind);
  if (formRules.isSerialRequired && !itemValues.serialNumber.trim()) fieldErrors.serialNumber = "Podaj numer seryjny";
  const quantityError = formRules.isQuantityLocked ? undefined : getQuantityError(itemValues.quantity, modelRules, isNewItem, qtyOnLoan);
  if (quantityError) fieldErrors.quantity = quantityError;
  return fieldErrors;
}

// Create body from valid form values: serialized items get quantity 1, consumables no serial.
export function toItemCreateRequest(itemValues: ItemFormValues, modelRules: ItemModelRules): ItemCreateRequest {
  const formRules = getItemFormRules(modelRules.kind);
  return {
    itemModelId: Number(itemValues.itemModelId),
    sectionId: Number(itemValues.sectionId),
    serialNumber: formRules.isSerialShown ? itemValues.serialNumber.trim() || null : null,
    quantity: formRules.isQuantityLocked ? 1 : Number(normalizeQuantityText(itemValues.quantity)),
  };
}

// Changed fields plus the stored version; a cleared serial is sent as an empty string.
export function toItemUpdateRequest(itemValues: ItemFormValues, storedItem: ItemResponse, modelRules: ItemModelRules): ItemUpdateRequest {
  const formRules = getItemFormRules(modelRules.kind);
  const changedFields: ItemUpdateRequest = { version: storedItem.version };
  if (Number(itemValues.sectionId) !== storedItem.sectionId) changedFields.sectionId = Number(itemValues.sectionId);
  if (formRules.isSerialShown && itemValues.serialNumber.trim() !== (storedItem.serialNumber ?? "")) {
    changedFields.serialNumber = itemValues.serialNumber.trim();
  }
  const nextQuantity = Number(normalizeQuantityText(itemValues.quantity));
  if (!formRules.isQuantityLocked && nextQuantity !== storedItem.quantity) changedFields.quantity = nextQuantity;
  return changedFields;
}
