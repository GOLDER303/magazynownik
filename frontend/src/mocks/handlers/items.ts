import { http, HttpResponse, type RequestHandler } from "msw";
import type { Role } from "../../auth/roles";
import { db, getNextId, type MockItem, type MockUser } from "../db";
import { getLowStock, getOnLoanQty, getStockRows } from "../stockRules";
import { getRequestUser } from "./auth";
import { createBadRequest, readBoolean, type RequestFields } from "./crud";
import { createErrorResponse, getApiUrl } from "./http";

type ItemCandidate = {
  id: number | undefined;
  itemModelId: number;
  sectionId: number;
  serialNumber: string | null;
  quantity: number;
};

// Signed in user of one of the roles, or a 401/403 response.
function authorizeRoles(request: Request, allowedRoles: Role[]): MockUser | Response {
  const requestUser = getRequestUser(request);
  if (!requestUser) return createErrorResponse(401, "Unauthorized");
  return allowedRoles.includes(requestUser.role) ? requestUser : createErrorResponse(403, "Forbidden");
}

// Item as returned by the API.
function toItemResponse(item: MockItem) {
  return { ...item };
}

// Serial number from the request; missing or empty means none.
function readSerialNumber(fields: RequestFields): string | null | Response {
  const fieldValue = fields.serialNumber;
  if (fieldValue === undefined || fieldValue === null || fieldValue === "") return null;
  if (typeof fieldValue !== "string") return createBadRequest("serialNumber must be a string");
  if (fieldValue.length > 100) return createBadRequest("serialNumber size must be at most 100");
  return fieldValue;
}

// Mirrors trg_validate_item_serial plus the quantity rules of decimal(12,3), units and serialized items.
function validateItemCandidate(candidate: ItemCandidate): Response | undefined {
  const itemModel = db.itemModels.find((storedModel) => storedModel.id === candidate.itemModelId);
  if (!itemModel) return createErrorResponse(404, "Not Found", "Item model not found");
  if (!db.sections.some((section) => section.id === candidate.sectionId)) {
    return createErrorResponse(404, "Not Found", "Section not found");
  }
  if (itemModel.kind === "serializable" && (candidate.serialNumber === null || !candidate.serialNumber.trim())) {
    return createBadRequest("Numer seryjny jest wymagany dla tego modelu");
  }
  if (itemModel.kind === "consumable" && candidate.serialNumber !== null) {
    return createBadRequest("Materiał zużywalny nie może mieć numeru seryjnego");
  }
  const { quantity } = candidate;
  if (!Number.isFinite(quantity) || quantity < 0) return createBadRequest("quantity must be greater than or equal to 0");
  if (quantity >= 1_000_000_000 || Math.round(quantity * 1000) / 1000 !== quantity) {
    return createBadRequest("quantity numeric value out of bounds");
  }
  const unit = db.units.find((storedUnit) => storedUnit.id === itemModel.unitId);
  if (unit && !unit.allowsFraction && !Number.isInteger(quantity)) return createBadRequest("quantity must be a whole number for this unit");
  if (itemModel.kind === "serializable" && quantity !== 1) return createBadRequest("quantity must be 1 for a serialized item");
  return getUniquenessConflict(candidate);
}

// Mirrors uq_item_model_serial and uq_item_stock_per_section.
function getUniquenessConflict(candidate: ItemCandidate): Response | undefined {
  const otherItems = db.items.filter((item) => item.id !== candidate.id && item.itemModelId === candidate.itemModelId);
  if (candidate.serialNumber !== null && otherItems.some((item) => item.serialNumber === candidate.serialNumber)) {
    return createErrorResponse(409, "Conflict", "Item with this serial number already exists for this model");
  }
  if (candidate.serialNumber === null && otherItems.some((item) => item.serialNumber === null && item.sectionId === candidate.sectionId)) {
    return createErrorResponse(409, "Conflict", "Item stock for this model already exists in this section");
  }
  return undefined;
}

const itemsUrl = getApiUrl("/items");
const itemUrl = getApiUrl("/items/:id");

export const itemHandlers: RequestHandler[] = [
  http.get(itemsUrl, ({ request }) => {
    const requestUser = authorizeRoles(request, ["warehouseman"]);
    if (requestUser instanceof Response) return requestUser;
    const searchParams = new URL(request.url).searchParams;
    const modelFilter = searchParams.get("itemModelId");
    const sectionFilter = searchParams.get("sectionId");
    const activeFilter = searchParams.get("active");
    const matchingItems = db.items.filter(
      (item) =>
        (!modelFilter || item.itemModelId === Number(modelFilter)) &&
        (!sectionFilter || item.sectionId === Number(sectionFilter)) &&
        (!activeFilter || String(item.isActive) === activeFilter),
    );
    return HttpResponse.json(matchingItems.map(toItemResponse));
  }),
  http.get(itemUrl, ({ request, params }) => {
    const requestUser = authorizeRoles(request, ["warehouseman"]);
    if (requestUser instanceof Response) return requestUser;
    const storedItem = db.items.find((item) => item.id === Number(params.id));
    return storedItem ? HttpResponse.json(toItemResponse(storedItem)) : createErrorResponse(404, "Not Found", "Item not found");
  }),
  http.post(itemsUrl, async ({ request }) => {
    const requestUser = authorizeRoles(request, ["warehouseman"]);
    if (requestUser instanceof Response) return requestUser;
    const fields = (await request.json()) as RequestFields;
    if (typeof fields.itemModelId !== "number") return createBadRequest("itemModelId must not be null");
    if (typeof fields.sectionId !== "number") return createBadRequest("sectionId must not be null");
    if (typeof fields.quantity !== "number") return createBadRequest("quantity must not be null");
    const serialNumber = readSerialNumber(fields);
    if (serialNumber instanceof Response) return serialNumber;
    const candidate = { id: undefined, itemModelId: fields.itemModelId, sectionId: fields.sectionId, serialNumber, quantity: fields.quantity };
    const validationResponse = validateItemCandidate(candidate);
    if (validationResponse) return validationResponse;
    const createdItem: MockItem = {
      ...candidate,
      id: getNextId(db.items),
      isActive: true,
      version: 0,
      createdAt: new Date().toISOString().slice(0, 19),
    };
    db.items.push(createdItem);
    return HttpResponse.json(toItemResponse(createdItem), { status: 201 });
  }),
  http.patch(itemUrl, async ({ request, params }) => {
    const requestUser = authorizeRoles(request, ["warehouseman"]);
    if (requestUser instanceof Response) return requestUser;
    const storedItem = db.items.find((item) => item.id === Number(params.id));
    if (!storedItem) return createErrorResponse(404, "Not Found", "Item not found");
    const fields = (await request.json()) as RequestFields;
    if (typeof fields.version !== "number") return createBadRequest("version must not be null");
    if (fields.version !== storedItem.version) return createErrorResponse(409, "Conflict", "Item was modified by another user");

    const serialNumber = fields.serialNumber === undefined || fields.serialNumber === null ? storedItem.serialNumber : readSerialNumber(fields);
    if (serialNumber instanceof Response) return serialNumber;
    const isActive = readBoolean(fields, "isActive", storedItem.isActive);
    if (isActive instanceof Response) return isActive;
    const candidate = {
      id: storedItem.id,
      itemModelId: storedItem.itemModelId,
      sectionId: typeof fields.sectionId === "number" ? fields.sectionId : storedItem.sectionId,
      serialNumber,
      quantity: typeof fields.quantity === "number" ? fields.quantity : storedItem.quantity,
    };
    const validationResponse = validateItemCandidate(candidate);
    if (validationResponse) return validationResponse;
    if (!isActive && storedItem.isActive && getOnLoanQty(db, storedItem) > 0) {
      return createErrorResponse(409, "Conflict", "Item is on loan");
    }
    if (candidate.quantity < getOnLoanQty(db, storedItem)) {
      return createErrorResponse(409, "Conflict", "Quantity is lower than the quantity on loan");
    }
    Object.assign(storedItem, candidate, { isActive, version: storedItem.version + 1 });
    return HttpResponse.json(toItemResponse(storedItem));
  }),
];

export const stockHandlers: RequestHandler[] = [
  http.get(getApiUrl("/stock"), ({ request }) => {
    const requestUser = authorizeRoles(request, ["warehouseman", "worker"]);
    if (requestUser instanceof Response) return requestUser;
    const includeInactive = new URL(request.url).searchParams.get("includeInactive") === "true";
    return HttpResponse.json(getStockRows(db, { includeInactive }));
  }),
  http.get(getApiUrl("/stock/low"), ({ request }) => {
    const requestUser = authorizeRoles(request, ["warehouseman"]);
    if (requestUser instanceof Response) return requestUser;
    return HttpResponse.json(getLowStock(db));
  }),
];
