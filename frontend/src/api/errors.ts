import { ApiError } from "./client";

const STATUS_MESSAGES: Record<number, string> = {
  400: "Niepoprawne dane formularza",
  403: "Brak uprawnień",
  404: "Nie znaleziono zasobu",
  409: "Konflikt danych",
};

const SERVER_ERROR_MESSAGE = "Błąd serwera";
const NETWORK_ERROR_MESSAGE = "Brak połączenia z serwerem";
const UNKNOWN_ERROR_MESSAGE = "Wystąpił nieoczekiwany błąd";

// Turns any thrown error into a Polish message, preferring per-status overrides, then the server message.
export function describeError(error: unknown, overrides: Partial<Record<number, string>> = {}): string {
  if (error instanceof ApiError) {
    const overrideMessage = overrides[error.status];
    if (overrideMessage) return overrideMessage;
    if (error.message) return error.message;
    if (error.status >= 500) return SERVER_ERROR_MESSAGE;
    return STATUS_MESSAGES[error.status] ?? UNKNOWN_ERROR_MESSAGE;
  }
  // fetch rejects with TypeError when the server cannot be reached.
  if (error instanceof TypeError) return NETWORK_ERROR_MESSAGE;
  return UNKNOWN_ERROR_MESSAGE;
}
