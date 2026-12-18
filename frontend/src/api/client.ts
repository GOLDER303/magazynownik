import { getToken } from "./token";

const API_BASE: string = import.meta.env.VITE_API_BASE ?? "/api/v1";

type ApiFetchInit = {
  method?: string;
  body?: unknown;
};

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
  return (await response.json()) as T;
}
