import { clearToken, getToken } from "./token";

export const API_BASE: string = import.meta.env.VITE_API_BASE ?? "/api/v1";
const LOGIN_PATH = "/auth/login";

type ApiFetchInit = {
  method?: string;
  body?: unknown;
};

// Error thrown for any non-2xx API response.
export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, message: string, body: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

let unauthorizedHandler: (() => void) | null = null;

// Registers the callback run when the session token is rejected.
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

// Calls the API with the stored bearer token and returns the parsed JSON body.
export async function apiFetch<T>(path: string, init: ApiFetchInit = {}): Promise<T> {
  const requestHeaders = new Headers({ Accept: "application/json" });
  const token = getToken();
  if (token) requestHeaders.set("Authorization", `Bearer ${token}`);
  if (init.body !== undefined) requestHeaders.set("Content-Type", "application/json");

  const response = await fetch(new URL(API_BASE + path, window.location.origin), {
    method: init.method ?? "GET",
    headers: requestHeaders,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const responseBody = await readResponseBody(response);

  if (!response.ok) {
    if (response.status === 401 && path !== LOGIN_PATH) {
      clearToken();
      unauthorizedHandler?.();
    }
    throw new ApiError(response.status, getErrorMessage(responseBody), responseBody);
  }
  return responseBody as T;
}

// Parses the body as JSON, plain text or nothing.
async function readResponseBody(response: Response): Promise<unknown> {
  const responseText = await response.text();
  if (!responseText) return undefined;
  try {
    return JSON.parse(responseText);
  } catch {
    return responseText;
  }
}

// Picks the message from a Spring error, a ProblemDetail or a plain text body.
function getErrorMessage(responseBody: unknown): string {
  if (typeof responseBody === "string") return responseBody;
  if (responseBody && typeof responseBody === "object") {
    const errorBody = responseBody as { detail?: unknown; message?: unknown };
    if (typeof errorBody.detail === "string" && errorBody.detail) return errorBody.detail;
    if (typeof errorBody.message === "string" && errorBody.message) return errorBody.message;
  }
  return "";
}
