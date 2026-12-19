import { http, HttpResponse } from "msw";
import { decodeJwtPayload } from "../../api/jwt";
import type { Role } from "../../auth/roles";
import { findUserByLogin, type MockUser } from "../db";
import { createFakeJwt } from "../jwt";
import { createErrorResponse, getApiUrl } from "./http";

const TOKEN_LIFETIME_SECONDS = 3600;

// Finds the active user named by the request's bearer token.
export function getRequestUser(request: Request): MockUser | undefined {
  const authorizationHeader = request.headers.get("Authorization") ?? "";
  const payload = decodeJwtPayload(authorizationHeader.replace(/^Bearer /, ""));
  if (!payload?.sub) return undefined;
  if (payload.exp !== undefined && payload.exp * 1000 <= Date.now()) return undefined;
  const user = findUserByLogin(payload.sub);
  return user?.isActive ? user : undefined;
}

// Signed in user of one of the roles, or a 401/403 response.
export function authorizeRoles(request: Request, allowedRoles: Role[]): MockUser | Response {
  const requestUser = getRequestUser(request);
  if (!requestUser) return createErrorResponse(401, "Unauthorized");
  return allowedRoles.includes(requestUser.role) ? requestUser : createErrorResponse(403, "Forbidden");
}

export const loginHandler = http.post(getApiUrl("/auth/login"), async ({ request }) => {
  const credentials = (await request.json()) as { login?: string; password?: string };
  const user = credentials.login ? findUserByLogin(credentials.login) : undefined;
  if (!user || !user.isActive || user.password !== credentials.password) {
    return createErrorResponse(401, "Unauthorized");
  }
  const expiresAtSeconds = Math.floor(Date.now() / 1000) + TOKEN_LIFETIME_SECONDS;
  return HttpResponse.json({ accessToken: createFakeJwt(user.login, expiresAtSeconds) });
});

export const meHandler = http.get(getApiUrl("/auth/me"), ({ request }) => {
  const user = getRequestUser(request);
  if (!user) return createErrorResponse(401, "Unauthorized");
  return HttpResponse.json({
    id: user.id,
    login: user.login,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
  });
});
