import { describe, expect, it } from "vitest";
import { apiFetch } from "../../api/client";
import { setToken } from "../../api/token";
import { createFakeJwt } from "../jwt";

type TokenResponse = { accessToken: string };

const nowSeconds = () => Math.floor(Date.now() / 1000);

describe("mock auth handlers", () => {
  it("logs in a seed user with the dev password", async () => {
    const tokenResponse = await apiFetch<TokenResponse>("/auth/login", {
      method: "POST",
      body: { login: "warehouseman", password: "password" },
    });

    expect(tokenResponse.accessToken).toEqual(expect.any(String));
  });

  it("rejects a wrong password with 401", async () => {
    await expect(
      apiFetch("/auth/login", { method: "POST", body: { login: "worker", password: "nope" } }),
    ).rejects.toMatchObject({ status: 401 });
  });

  it("returns the user and role for the token's login", async () => {
    const tokenResponse = await apiFetch<TokenResponse>("/auth/login", {
      method: "POST",
      body: { login: "worker", password: "password" },
    });
    setToken(tokenResponse.accessToken, false);

    const currentUser = await apiFetch("/auth/me");

    expect(currentUser).toEqual({ id: 3, login: "worker", firstName: "Wade", lastName: "Worker", role: "worker" });
  });

  it("returns 401 for an expired token", async () => {
    setToken(createFakeJwt("admin", nowSeconds() - 5), false);

    await expect(apiFetch("/auth/me")).rejects.toMatchObject({ status: 401 });
  });

  it("returns 401 without a token", async () => {
    await expect(apiFetch("/auth/me")).rejects.toMatchObject({ status: 401 });
  });
});
