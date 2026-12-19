import { http, HttpResponse, type JsonBodyType, type RequestHandler } from "msw";
import type { Role } from "../../auth/roles";
import { getNextId } from "../db";
import { authorizeRoles } from "./auth";
import { createErrorResponse, getApiUrl } from "./http";

export type RequestFields = Record<string, unknown>;

type CrudHandlerConfig<TRecord extends { id: number }> = {
  path: string;
  readRoles: Role[];
  writeRoles: Role[];
  getRecords: () => TRecord[];
  toResponse: (record: TRecord) => JsonBodyType;
  // Validates create fields or patch fields merged onto the stored record.
  buildRecord: (fields: RequestFields, recordId: number | undefined) => Omit<TRecord, "id"> | Response;
  getDeleteConflict?: (record: TRecord) => string | undefined;
  notFoundMessage: string;
};

// Spring-style 400 response.
export function createBadRequest(message: string): Response {
  return createErrorResponse(400, "Bad Request", message);
}

// Reads a required string up to a max length, or returns a 400 response.
export function readRequiredString(fields: RequestFields, key: string, maxLength: number): string | Response {
  const fieldValue = fields[key];
  if (typeof fieldValue !== "string" || !fieldValue.trim()) return createBadRequest(`${key} must not be null`);
  if (fieldValue.length > maxLength) return createBadRequest(`${key} size must be at most ${maxLength}`);
  return fieldValue;
}

// Reads an optional string up to a max length, or returns a 400 response.
export function readOptionalString(fields: RequestFields, key: string, maxLength: number): string | null | Response {
  const fieldValue = fields[key];
  if (fieldValue === undefined || fieldValue === null || fieldValue === "") return null;
  if (typeof fieldValue !== "string") return createBadRequest(`${key} must be a string`);
  if (fieldValue.length > maxLength) return createBadRequest(`${key} size must be at most ${maxLength}`);
  return fieldValue;
}

// Reads an optional boolean with a default, or returns a 400 response.
export function readBoolean(fields: RequestFields, key: string, defaultValue: boolean): boolean | Response {
  const fieldValue = fields[key];
  if (fieldValue === undefined || fieldValue === null) return defaultValue;
  if (typeof fieldValue !== "boolean") return createBadRequest(`${key} must be a boolean`);
  return fieldValue;
}

// Drops null and undefined values, which PATCH treats as unchanged.
export function getDefinedFields(body: RequestFields): RequestFields {
  return Object.fromEntries(Object.entries(body).filter(([, fieldValue]) => fieldValue !== undefined && fieldValue !== null));
}

// Builds list, get, create, patch and delete handlers over one mock table.
export function createCrudHandlers<TRecord extends { id: number }>(config: CrudHandlerConfig<TRecord>): RequestHandler[] {
  const collectionUrl = getApiUrl(config.path);
  const itemUrl = `${collectionUrl}/:id`;
  const findRecord = (idParam: unknown) => config.getRecords().find((record) => record.id === Number(idParam));
  const createNotFoundResponse = () => createErrorResponse(404, "Not Found", config.notFoundMessage);

  return [
    http.get(collectionUrl, ({ request }) => {
      const readUser = authorizeRoles(request, config.readRoles);
      if (readUser instanceof Response) return readUser;
      return HttpResponse.json(config.getRecords().map(config.toResponse));
    }),
    http.get(itemUrl, ({ request, params }) => {
      const readUser = authorizeRoles(request, config.readRoles);
      if (readUser instanceof Response) return readUser;
      const storedRecord = findRecord(params.id);
      return storedRecord ? HttpResponse.json(config.toResponse(storedRecord)) : createNotFoundResponse();
    }),
    http.post(collectionUrl, async ({ request }) => {
      const writeUser = authorizeRoles(request, config.writeRoles);
      if (writeUser instanceof Response) return writeUser;
      const recordFields = config.buildRecord((await request.json()) as RequestFields, undefined);
      if (recordFields instanceof Response) return recordFields;
      const createdRecord = { ...recordFields, id: getNextId(config.getRecords()) } as TRecord;
      config.getRecords().push(createdRecord);
      return HttpResponse.json(config.toResponse(createdRecord), { status: 201 });
    }),
    http.patch(itemUrl, async ({ request, params }) => {
      const writeUser = authorizeRoles(request, config.writeRoles);
      if (writeUser instanceof Response) return writeUser;
      const storedRecord = findRecord(params.id);
      if (!storedRecord) return createNotFoundResponse();
      const patchFields = getDefinedFields((await request.json()) as RequestFields);
      const recordFields = config.buildRecord({ ...storedRecord, ...patchFields }, storedRecord.id);
      if (recordFields instanceof Response) return recordFields;
      Object.assign(storedRecord, recordFields);
      return HttpResponse.json(config.toResponse(storedRecord));
    }),
    http.delete(itemUrl, ({ request, params }) => {
      const writeUser = authorizeRoles(request, config.writeRoles);
      if (writeUser instanceof Response) return writeUser;
      const storedRecord = findRecord(params.id);
      if (!storedRecord) return createNotFoundResponse();
      const conflictMessage = config.getDeleteConflict?.(storedRecord);
      if (conflictMessage) return createErrorResponse(409, "Conflict", conflictMessage);
      const records = config.getRecords();
      records.splice(records.indexOf(storedRecord), 1);
      return new HttpResponse(null, { status: 204 });
    }),
  ];
}
