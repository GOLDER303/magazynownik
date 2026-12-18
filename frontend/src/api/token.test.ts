import { describe, expect, it } from "vitest";
import { createFakeJwt } from "../mocks/jwt";
import { dropExpiredToken, getToken, setToken } from "./token";

const nowSeconds = () => Math.floor(Date.now() / 1000);

describe("token storage", () => {
  it("keeps a remembered token in localStorage", () => {
    setToken("remembered", true);

    expect(localStorage.getItem("magazynownik.token")).toBe("remembered");
    expect(sessionStorage.getItem("magazynownik.token")).toBeNull();
  });

  it("keeps a not remembered token in sessionStorage", () => {
    setToken("session-only", false);

    expect(sessionStorage.getItem("magazynownik.token")).toBe("session-only");
    expect(localStorage.getItem("magazynownik.token")).toBeNull();
  });

  it("drops an expired token and reports it", () => {
    setToken(createFakeJwt("worker", nowSeconds() - 10), true);

    expect(dropExpiredToken()).toBe(true);
    expect(getToken()).toBeNull();
  });

  it("drops a malformed token and reports it", () => {
    localStorage.setItem("magazynownik.token", "abc");

    expect(dropExpiredToken()).toBe(true);
    expect(getToken()).toBeNull();
  });

  it("keeps a valid token", () => {
    const validToken = createFakeJwt("worker", nowSeconds() + 3600);
    setToken(validToken, false);

    expect(dropExpiredToken()).toBe(false);
    expect(getToken()).toBe(validToken);
  });

  it("reports nothing when no token is stored", () => {
    expect(dropExpiredToken()).toBe(false);
  });
});
