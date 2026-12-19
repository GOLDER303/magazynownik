import { db, type MockCategory, type MockItemModel, type MockSectionType, type MockUnit } from "../db";
import {
  createBadRequest,
  createCrudHandlers,
  readBoolean,
  readOptionalString,
  readRequiredString,
  type RequestFields,
} from "./crud";
import { createErrorResponse } from "./http";

const ITEM_KINDS: MockItemModel["kind"][] = ["serializable", "returnable", "consumable"];

// Mock records already match the API response DTOs.
function toIdentityResponse<TRecord extends { id: number }>(record: TRecord) {
  return { ...record };
}

// Whether a category is the start category or lies below it.
function isCategoryWithin(startCategoryId: number, ancestorId: number): boolean {
  const visitedIds = new Set<number>();
  let nextId: number | null = startCategoryId;
  while (nextId !== null && !visitedIds.has(nextId)) {
    if (nextId === ancestorId) return true;
    visitedIds.add(nextId);
    nextId = db.categories.find((category) => category.id === nextId)?.parentId ?? null;
  }
  return false;
}

const unitHandlers = createCrudHandlers<MockUnit>({
  path: "/units",
  readRoles: ["warehouseman"],
  writeRoles: ["warehouseman"],
  getRecords: () => db.units,
  toResponse: toIdentityResponse,
  notFoundMessage: "Unit not found",
  buildRecord: (fields, recordId) => {
    const symbol = readRequiredString(fields, "symbol", 10);
    if (symbol instanceof Response) return symbol;
    const name = readRequiredString(fields, "name", 50);
    if (name instanceof Response) return name;
    const allowsFraction = readBoolean(fields, "allowsFraction", false);
    if (allowsFraction instanceof Response) return allowsFraction;
    const isActive = readBoolean(fields, "isActive", true);
    if (isActive instanceof Response) return isActive;
    if (db.units.some((unit) => unit.symbol === symbol && unit.id !== recordId)) {
      return createErrorResponse(409, "Conflict", "Unit symbol already exists");
    }
    return { symbol, name, allowsFraction, isActive };
  },
  getDeleteConflict: (unit) =>
    db.itemModels.some((itemModel) => itemModel.unitId === unit.id) ? "Unit is referenced by item models" : undefined,
});

const categoryHandlers = createCrudHandlers<MockCategory>({
  path: "/categories",
  readRoles: ["warehouseman", "worker"],
  writeRoles: ["warehouseman"],
  getRecords: () => db.categories,
  toResponse: toIdentityResponse,
  notFoundMessage: "Category not found",
  buildRecord: (fields, recordId) => {
    const name = readRequiredString(fields, "name", 100);
    if (name instanceof Response) return name;
    const isActive = readBoolean(fields, "isActive", true);
    if (isActive instanceof Response) return isActive;
    const parentId = typeof fields.parentId === "number" ? fields.parentId : null;
    if (parentId !== null && !db.categories.some((category) => category.id === parentId)) {
      return createErrorResponse(404, "Not Found", "Category not found");
    }
    if (parentId !== null && recordId !== undefined && isCategoryWithin(parentId, recordId)) {
      return createErrorResponse(409, "Conflict", "Category parent would create a cycle");
    }
    if (db.categories.some((category) => category.parentId === parentId && category.name === name && category.id !== recordId)) {
      return createErrorResponse(409, "Conflict", "Category name already exists under this parent");
    }
    return { parentId, name, isActive };
  },
  getDeleteConflict: (category) => {
    if (db.categories.some((storedCategory) => storedCategory.parentId === category.id)) return "Category has child categories";
    return db.itemModels.some((itemModel) => itemModel.categoryId === category.id)
      ? "Category is referenced by item models"
      : undefined;
  },
});

const sectionTypeHandlers = createCrudHandlers<MockSectionType>({
  path: "/section-types",
  readRoles: ["warehouseman"],
  writeRoles: ["warehouseman"],
  getRecords: () => db.sectionTypes,
  toResponse: toIdentityResponse,
  notFoundMessage: "Section type not found",
  buildRecord: (fields, recordId) => {
    const code = readRequiredString(fields, "code", 30);
    if (code instanceof Response) return code;
    const name = readRequiredString(fields, "name", 80);
    if (name instanceof Response) return name;
    const canBeRoot = readBoolean(fields, "canBeRoot", false);
    if (canBeRoot instanceof Response) return canBeRoot;
    const isActive = readBoolean(fields, "isActive", true);
    if (isActive instanceof Response) return isActive;
    if (db.sectionTypes.some((sectionType) => sectionType.code === code && sectionType.id !== recordId)) {
      return createErrorResponse(409, "Conflict", "Section type code already exists");
    }
    return { code, name, canBeRoot, isActive };
  },
  getDeleteConflict: (sectionType) =>
    db.sections.some((section) => section.sectionTypeId === sectionType.id)
      ? "Section type is referenced by sections"
      : undefined,
});

// Reads a min quantity that is at least 0 with at most 9 integer digits and 3 decimals, or returns a 400 response.
function readMinQuantity(fields: RequestFields): number | null | Response {
  const fieldValue = fields.minQuantity;
  if (fieldValue === undefined || fieldValue === null) return null;
  if (typeof fieldValue !== "number" || fieldValue < 0) return createBadRequest("minQuantity must be greater than or equal to 0");
  if (fieldValue >= 1_000_000_000) return createBadRequest("minQuantity numeric value out of bounds");
  if (Math.round(fieldValue * 1000) / 1000 !== fieldValue) return createBadRequest("minQuantity numeric value out of bounds");
  return fieldValue;
}

// Reads a required id that must point to an existing record, or returns a 400/404 response.
function readReferenceId(fields: RequestFields, key: string, records: { id: number }[], label: string): number | Response {
  const fieldValue = fields[key];
  if (typeof fieldValue !== "number") return createBadRequest(`${key} must not be null`);
  return records.some((record) => record.id === fieldValue) ? fieldValue : createErrorResponse(404, "Not Found", `${label} not found`);
}

const itemModelHandlers = createCrudHandlers<MockItemModel>({
  path: "/item-models",
  readRoles: ["warehouseman"],
  writeRoles: ["warehouseman"],
  getRecords: () => db.itemModels,
  toResponse: toIdentityResponse,
  notFoundMessage: "Item model not found",
  buildRecord: (fields, recordId) => {
    const name = readRequiredString(fields, "name", 150);
    if (name instanceof Response) return name;
    const shortName = readRequiredString(fields, "shortName", 50);
    if (shortName instanceof Response) return shortName;
    if (typeof fields.kind !== "string" || !ITEM_KINDS.includes(fields.kind as MockItemModel["kind"])) {
      return createBadRequest("kind must be serializable, returnable or consumable");
    }
    const minQuantity = readMinQuantity(fields);
    if (minQuantity instanceof Response) return minQuantity;
    const description = readOptionalString(fields, "description", 10_000);
    if (description instanceof Response) return description;
    const isActive = readBoolean(fields, "isActive", true);
    if (isActive instanceof Response) return isActive;
    if (db.itemModels.some((itemModel) => itemModel.name === name && itemModel.id !== recordId)) {
      return createErrorResponse(409, "Conflict", "Item model name already exists");
    }
    if (db.itemModels.some((itemModel) => itemModel.shortName === shortName && itemModel.id !== recordId)) {
      return createErrorResponse(409, "Conflict", "Item model short name already exists");
    }
    const categoryId = readReferenceId(fields, "categoryId", db.categories, "Category");
    if (categoryId instanceof Response) return categoryId;
    const unitId = readReferenceId(fields, "unitId", db.units, "Unit");
    if (unitId instanceof Response) return unitId;
    return { categoryId, name, shortName, kind: fields.kind as MockItemModel["kind"], unitId, minQuantity, description, isActive };
  },
});

export const catalogHandlers = [...unitHandlers, ...categoryHandlers, ...sectionTypeHandlers, ...itemModelHandlers];
