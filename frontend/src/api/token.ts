import { decodeJwtPayload } from "./jwt";

const TOKEN_KEY = "magazynownik.token";

// Returns the stored access token, preferring the remembered one.
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
}

// Stores the token in localStorage when remembered, otherwise in sessionStorage.
export function setToken(token: string, isRemembered: boolean): void {
  clearToken();
  (isRemembered ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}

// Removes a stored token that is malformed or past its exp and tells whether it did.
export function dropExpiredToken(): boolean {
  const token = getToken();
  if (!token) return false;
  const payload = decodeJwtPayload(token);
  const isExpired = !payload || (payload.exp !== undefined && payload.exp * 1000 <= Date.now());
  if (isExpired) clearToken();
  return isExpired;
}
