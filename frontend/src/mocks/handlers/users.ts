import { http, HttpResponse } from "msw";
import type { Role } from "../../auth/roles";
import { db, getNextId, type MockUser } from "../db";
import { getRequestUser } from "./auth";
import { createBadRequest, getDefinedFields, readOptionalString, readRequiredString, type RequestFields } from "./crud";
import { buildAddressFields, toAddressResponse } from "./dictionaries";
import { createErrorResponse, getApiUrl } from "./http";

const USER_ROLES: Role[] = ["admin", "warehouseman", "worker"];
const usersUrl = getApiUrl("/users");
const userUrl = `${usersUrl}/:id`;

// User as returned by the API, without the password.
function toUserResponse(user: MockUser) {
  const address = db.addresses.find((storedAddress) => storedAddress.id === user.addressId);
  return {
    id: user.id,
    login: user.login,
    firstName: user.firstName,
    secondName: user.secondName,
    lastName: user.lastName,
    contactNumber: user.contactNumber,
    address: address ? toAddressResponse(address) : null,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

// Validates user fields other than the address, or returns an error response.
function buildUserFields(fields: RequestFields, userId: number | undefined) {
  const login = readRequiredString(fields, "login", 50);
  if (login instanceof Response) return login;
  const password = readRequiredString(fields, "password", 255);
  if (password instanceof Response) return password;
  const firstName = readRequiredString(fields, "firstName", 80);
  if (firstName instanceof Response) return firstName;
  const secondName = readOptionalString(fields, "secondName", 80);
  if (secondName instanceof Response) return secondName;
  const lastName = readRequiredString(fields, "lastName", 80);
  if (lastName instanceof Response) return lastName;
  const contactNumber = readOptionalString(fields, "contactNumber", 20);
  if (contactNumber instanceof Response) return contactNumber;
  if (!USER_ROLES.includes(fields.role as Role)) return createBadRequest("role must be one of admin, warehouseman, worker");
  if (fields.isActive !== undefined && typeof fields.isActive !== "boolean") return createBadRequest("isActive must be a boolean");
  if (db.users.some((user) => user.login === login && user.id !== userId)) {
    return createErrorResponse(409, "Conflict", "Login already exists");
  }
  return {
    login,
    password,
    firstName,
    secondName,
    lastName,
    contactNumber,
    role: fields.role as Role,
    isActive: fields.isActive ?? true,
  };
}

// Tells whether any loan was issued to or by the user.
function hasLoanHistory(userId: number): boolean {
  return db.loans.some((loan) => loan.borrowerId === userId || loan.issuedById === userId);
}

// Returns the caller when they may read users; a warehouseman reads workers and warehousemen, otherwise an error response.
function authorizeRead(request: Request, requestedRole: string | null): MockUser | Response {
  const requestUser = getRequestUser(request);
  if (!requestUser) return createErrorResponse(401, "Unauthorized");
  const isAllowed = requestUser.role === "admin" || (requestUser.role === "warehouseman" && (requestedRole === "worker" || requestedRole === "warehouseman"));
  return isAllowed ? requestUser : createErrorResponse(403, "Forbidden");
}

// Returns the admin caller, otherwise an error response.
function authorizeWrite(request: Request): MockUser | Response {
  const requestUser = getRequestUser(request);
  if (!requestUser) return createErrorResponse(401, "Unauthorized");
  return requestUser.role === "admin" ? requestUser : createErrorResponse(403, "Forbidden");
}

const createUserNotFoundResponse = () => createErrorResponse(404, "Not Found", "User not found");
const findUser = (idParam: unknown) => db.users.find((user) => user.id === Number(idParam));

export const userHandlers = [
  http.get(usersUrl, ({ request }) => {
    const searchParams = new URL(request.url).searchParams;
    const roleFilter = searchParams.get("role");
    const activeFilter = searchParams.get("active");
    const searchText = searchParams.get("q")?.toLowerCase() ?? "";
    const requestUser = authorizeRead(request, roleFilter);
    if (requestUser instanceof Response) return requestUser;
    const matchingUsers = db.users.filter(
      (user) =>
        (!roleFilter || user.role === roleFilter) &&
        (!activeFilter || String(user.isActive) === activeFilter) &&
        (!searchText || `${user.login} ${user.firstName} ${user.lastName}`.toLowerCase().includes(searchText)),
    );
    return HttpResponse.json(matchingUsers.map(toUserResponse));
  }),
  http.get(userUrl, ({ request, params }) => {
    const storedUser = findUser(params.id);
    const requestUser = authorizeRead(request, storedUser?.role ?? null);
    if (requestUser instanceof Response) return requestUser;
    return storedUser ? HttpResponse.json(toUserResponse(storedUser)) : createUserNotFoundResponse();
  }),
  http.post(usersUrl, async ({ request }) => {
    const requestUser = authorizeWrite(request);
    if (requestUser instanceof Response) return requestUser;
    const requestFields = (await request.json()) as RequestFields;
    const userFields = buildUserFields(requestFields, undefined);
    if (userFields instanceof Response) return userFields;
    const addressFields = buildAddressFields((requestFields.address ?? {}) as RequestFields);
    if (addressFields instanceof Response) return addressFields;

    const createdAddress = { ...addressFields, id: getNextId(db.addresses) };
    db.addresses.push(createdAddress);
    const createdUser: MockUser = {
      ...userFields,
      id: getNextId(db.users),
      addressId: createdAddress.id,
      createdAt: new Date().toISOString(),
    };
    db.users.push(createdUser);
    return HttpResponse.json(toUserResponse(createdUser), { status: 201 });
  }),
  http.patch(userUrl, async ({ request, params }) => {
    const requestUser = authorizeWrite(request);
    if (requestUser instanceof Response) return requestUser;
    const storedUser = findUser(params.id);
    if (!storedUser) return createUserNotFoundResponse();
    const patchFields = getDefinedFields((await request.json()) as RequestFields);
    if (storedUser.id === requestUser.id && patchFields.isActive === false) {
      return createErrorResponse(409, "Conflict", "Cannot deactivate own account");
    }
    if (storedUser.id === requestUser.id && patchFields.role !== undefined && patchFields.role !== storedUser.role) {
      return createErrorResponse(409, "Conflict", "Cannot change own role");
    }
    const userFields = buildUserFields({ ...storedUser, ...patchFields }, storedUser.id);
    if (userFields instanceof Response) return userFields;

    const storedAddress = db.addresses.find((address) => address.id === storedUser.addressId);
    if (patchFields.address && storedAddress) {
      const addressPatch = getDefinedFields(patchFields.address as RequestFields);
      const addressFields = buildAddressFields({ ...storedAddress, ...addressPatch });
      if (addressFields instanceof Response) return addressFields;
      Object.assign(storedAddress, addressFields);
    }
    Object.assign(storedUser, userFields);
    return HttpResponse.json(toUserResponse(storedUser));
  }),
  http.delete(userUrl, ({ request, params }) => {
    const requestUser = authorizeWrite(request);
    if (requestUser instanceof Response) return requestUser;
    const storedUser = findUser(params.id);
    if (!storedUser) return createUserNotFoundResponse();
    if (storedUser.id === requestUser.id) return createErrorResponse(409, "Conflict", "Cannot delete own account");
    if (hasLoanHistory(storedUser.id)) return createErrorResponse(409, "Conflict", "User is referenced by loans");
    db.users.splice(db.users.indexOf(storedUser), 1);
    return new HttpResponse(null, { status: 204 });
  }),
];
