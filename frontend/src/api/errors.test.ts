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
    expect(describeError(new ApiError(status, "", undefined))).toBe(expectedMessage);
  });

  it("prefers a per-status override", () => {
    const conflictError = new ApiError(409, "", undefined);

    expect(describeError(conflictError, { 409: "Login jest już zajęty" })).toBe("Login jest już zajęty");
  });

  it("prefers the server message over the status default", () => {
    const conflictError = new ApiError(409, "Sprzęt jest wypożyczony", undefined);

    expect(describeError(conflictError)).toBe("Sprzęt jest wypożyczony");
  });

  it("prefers a per-status override over the server message", () => {
    const conflictError = new ApiError(409, "Sprzęt jest wypożyczony", undefined);

    expect(describeError(conflictError, { 409: "Login jest już zajęty" })).toBe("Login jest już zajęty");
  });

  it("uses the server message for server errors too", () => {
    expect(describeError(new ApiError(500, "Baza niedostępna", undefined))).toBe("Baza niedostępna");
  });

  it("describes a failed fetch as a missing connection", () => {
    expect(describeError(new TypeError("Failed to fetch"))).toBe("Brak połączenia z serwerem");
  });

  it("falls back to a generic message for unknown errors", () => {
    expect(describeError(new Error("boom"))).toBe("Wystąpił nieoczekiwany błąd");
  });
});
