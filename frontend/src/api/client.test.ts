import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { server } from "../mocks/server";
import { ApiError, apiFetch, setUnauthorizedHandler } from "./client";
import { describeError } from "./errors";
import { getToken, setToken } from "./token";

const API = "/api/v1";

describe("apiFetch", () => {
  it("sends the stored token as a bearer header", async () => {
    let authorizationHeader: string | null = null;
    server.use(
      http.get(`${API}/countries`, ({ request }) => {
        authorizationHeader = request.headers.get("Authorization");
        return HttpResponse.json([]);
      }),
    );
    setToken("token-123", false);

    await apiFetch("/countries");

    expect(authorizationHeader).toBe("Bearer token-123");
  });

  it("sends JSON body and parses the JSON response", async () => {
    server.use(
      http.post(`${API}/countries`, async ({ request }) => {
        const requestBody = (await request.json()) as { code: string };
        return HttpResponse.json({ id: 7, code: requestBody.code }, { status: 201 });
      }),
    );

    const createdCountry = await apiFetch<{ id: number; code: string }>("/countries", {
      method: "POST",
      body: { code: "CZ" },
    });

    expect(createdCountry).toEqual({ id: 7, code: "CZ" });
  });

  it("returns undefined for 204 responses", async () => {
    server.use(http.delete(`${API}/countries/1`, () => new HttpResponse(null, { status: 204 })));

    await expect(apiFetch("/countries/1", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("throws ApiError with status and message on error responses", async () => {
    server.use(
      http.get(`${API}/countries/9`, () =>
        HttpResponse.json({ status: 404, error: "Not Found", message: "Country not found" }, { status: 404 }),
      ),
    );

    const thrownError = await apiFetch("/countries/9").catch((error: unknown) => error);

    expect(thrownError).toBeInstanceOf(ApiError);
    expect(thrownError).toMatchObject({ status: 404, message: "Country not found" });
  });

  it("reads ProblemDetail detail as the error message", async () => {
    server.use(
      http.get(`${API}/countries/9`, () =>
        HttpResponse.json({ status: 409, title: "Conflict", detail: "Kod zajęty" }, { status: 409 }),
      ),
    );

    await expect(apiFetch("/countries/9")).rejects.toMatchObject({ status: 409, message: "Kod zajęty" });
  });

  it("keeps the raw text body but not as the message", async () => {
    server.use(http.get(`${API}/countries/9`, () => new HttpResponse("not here", { status: 404 })));

    const thrownError = await apiFetch("/countries/9").catch((error: unknown) => error);

    expect(thrownError).toMatchObject({ status: 404, message: "", body: "not here" });
    expect(describeError(thrownError)).toBe("Nie znaleziono zasobu");
  });

  it("shows a Polish server error for an HTML 502 page", async () => {
    server.use(
      http.get(`${API}/countries`, () =>
        HttpResponse.text("<html><body>Bad Gateway</body></html>", {
          status: 502,
          headers: { "Content-Type": "text/html" },
        }),
      ),
    );

    const thrownError = await apiFetch("/countries").catch((error: unknown) => error);

    expect(describeError(thrownError)).toBe("Błąd serwera");
  });

  it("ignores a Spring error body with an empty message", async () => {
    server.use(
      http.get(`${API}/countries/9`, () =>
        HttpResponse.json({ status: 404, error: "Not Found", message: "" }, { status: 404 }),
      ),
    );

    const thrownError = await apiFetch("/countries/9").catch((error: unknown) => error);

    expect(describeError(thrownError)).toBe("Nie znaleziono zasobu");
  });

  it("clears the token and calls the unauthorized handler on 401", async () => {
    server.use(http.get(`${API}/countries`, () => new HttpResponse(null, { status: 401 })));
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    setToken("token-123", true);

    await expect(apiFetch("/countries")).rejects.toMatchObject({ status: 401 });

    expect(getToken()).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it("does not treat 401 from login as an expired session", async () => {
    server.use(http.post(`${API}/auth/login`, () => new HttpResponse(null, { status: 401 })));
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    await expect(
      apiFetch("/auth/login", { method: "POST", body: { login: "a", password: "b" } }),
    ).rejects.toMatchObject({ status: 401 });

    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
