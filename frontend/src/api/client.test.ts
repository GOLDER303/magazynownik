import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "../mocks/server";
import { apiFetch } from "./client";
import { setToken } from "./token";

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
});
