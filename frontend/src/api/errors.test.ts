import { describe, expect, it } from "vitest";
import { ApiError } from "./client";
import { describeError } from "./errors";

describe("describeError", () => {
  it.each([
    [400, "Niepoprawne dane formularza"],
    [403, "Brak uprawnień"],
    [404, "Nie znaleziono zasobu"],
    [409, "Konflikt danych"],
    [500, "Błąd serwera"],
    [503, "Błąd serwera"],
  ])("maps status %i to a Polish message", (status, expectedMessage) => {
    expect(describeError(new ApiError(status, "English message", undefined))).toBe(expectedMessage);
  });

  it("prefers a per-status override", () => {
    const conflictError = new ApiError(409, "", undefined);

    expect(describeError(conflictError, { 409: "Login jest już zajęty" })).toBe("Login jest już zajęty");
  });

  it("describes a failed fetch as a missing connection", () => {
    expect(describeError(new TypeError("Failed to fetch"))).toBe("Brak połączenia z serwerem");
  });

  it("falls back to a generic message for unknown errors", () => {
    expect(describeError(new Error("boom"))).toBe("Wystąpił nieoczekiwany błąd");
  });
});
