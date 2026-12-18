import type { ItemKind, ItemModelRequest, ItemModelResponse } from "../../api/types";

export type ModelFormValues = {
  categoryId: string;
  name: string;
  shortName: string;
  kind: ItemKind;
  unitId: string;
  minQuantity: string;
  description: string;
  isActive: boolean;
};

export type ModelFieldErrors = Partial<Record<keyof ModelFormValues, string>>;

export const EMPTY_MODEL_VALUES: ModelFormValues = {
  categoryId: "",
  name: "",
  shortName: "",
  kind: "serializable",
  unitId: "",
  minQuantity: "",
  description: "",
  isActive: true,
};

// Form values prefilled from a stored model.
export function getModelFormValues(model: ItemModelResponse | undefined): ModelFormValues {
  if (!model) return EMPTY_MODEL_VALUES;
  return {
    categoryId: String(model.categoryId),
    name: model.name,
    shortName: model.shortName,
    kind: model.kind,
    unitId: String(model.unitId),
    minQuantity: model.minQuantity === null ? "" : String(model.minQuantity).replace(".", ","),
    description: model.description ?? "",
    isActive: model.isActive,
  };
}

// Number typed in the min quantity field, or undefined when it is empty.
function parseMinQuantity(minQuantityText: string): number | undefined {
  const normalizedText = minQuantityText.trim().replace(",", ".");
  return normalizedText ? Number(normalizedText) : undefined;
}

// Field errors of a model form; storedModel is set when editing.
export function validateModelValues(values: ModelFormValues, storedModel?: ItemModelResponse): ModelFieldErrors {
  const fieldErrors: ModelFieldErrors = {};
  if (!values.name.trim()) fieldErrors.name = "Podaj nazwę modelu";
  if (!values.shortName.trim()) fieldErrors.shortName = "Podaj skrót modelu";
  if (!values.categoryId) fieldErrors.categoryId = "Wybierz kategorię";
  if (!values.unitId) fieldErrors.unitId = "Wybierz jednostkę";

  const minQuantityText = values.minQuantity.trim().replace(",", ".");
  if (minQuantityText) {
    if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(minQuantityText)) fieldErrors.minQuantity = "Min. ilość musi być liczbą";
    else if (Number(minQuantityText) < 0) fieldErrors.minQuantity = "Min. ilość nie może być ujemna";
    else if (/^\d{10,}/.test(minQuantityText)) fieldErrors.minQuantity = "Min. ilość: maksymalnie 9 cyfr przed przecinkiem";
    else if (/\.\d{4,}$/.test(minQuantityText)) fieldErrors.minQuantity = "Min. ilość: maksymalnie 3 miejsca po przecinku";
  } else if (storedModel && storedModel.minQuantity !== null) {
    fieldErrors.minQuantity = "Nie można usunąć min. ilości, wpisz 0";
  }
  return fieldErrors;
}

// Create body built from valid form values.
export function toModelRequest(values: ModelFormValues): ItemModelRequest {
  return {
    categoryId: Number(values.categoryId),
    name: values.name.trim(),
    shortName: values.shortName.trim(),
    kind: values.kind,
    unitId: Number(values.unitId),
    minQuantity: parseMinQuantity(values.minQuantity) ?? null,
    description: values.description.trim() || null,
    isActive: values.isActive,
  };
}

// Fields that differ from the stored model; a cleared description is sent as an empty string.
export function toModelUpdateRequest(values: ModelFormValues, storedModel: ItemModelResponse): Partial<ItemModelRequest> {
  const storedValues = getModelFormValues(storedModel);
  const changedFields: Partial<ItemModelRequest> = {};
  if (values.categoryId !== storedValues.categoryId) changedFields.categoryId = Number(values.categoryId);
  if (values.name.trim() !== storedValues.name) changedFields.name = values.name.trim();
  if (values.shortName.trim() !== storedValues.shortName) changedFields.shortName = values.shortName.trim();
  if (values.kind !== storedValues.kind) changedFields.kind = values.kind;
  if (values.unitId !== storedValues.unitId) changedFields.unitId = Number(values.unitId);
  const nextMinQuantity = parseMinQuantity(values.minQuantity);
  if (nextMinQuantity !== undefined && nextMinQuantity !== storedModel.minQuantity) changedFields.minQuantity = nextMinQuantity;
  if (values.description.trim() !== storedValues.description) changedFields.description = values.description.trim();
  if (values.isActive !== storedValues.isActive) changedFields.isActive = values.isActive;
  return changedFields;
}
