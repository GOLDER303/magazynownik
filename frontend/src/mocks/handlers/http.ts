import { HttpResponse } from "msw";
import { API_BASE } from "../../api/client";

// Full API URL pattern for a handler path.
export function getApiUrl(path: string): string {
  return API_BASE + path;
}

// Spring-style error response.
export function createErrorResponse(status: number, error: string, message = "") {
  return HttpResponse.json(
    { timestamp: new Date().toISOString(), status, error, message, path: "" },
    { status },
  );
}
