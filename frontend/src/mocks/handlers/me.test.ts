import { beforeEach, describe, expect, it } from "vitest";
import { apiFetch } from "../../api/client";
import { setToken } from "../../api/token";
import { db } from "../db";
import { createFakeJwt } from "../jwt";

// Signs the next requests in as the given seed login.
function signInAs(login: string) {
  setToken(createFakeJwt(login, Math.floor(Date.now() / 1000) + 3600), false);
}

beforeEach(() => signInAs("worker"));

describe("mock /me", () => {
  it("returns the caller with the address and no password", async () => {
    const me = await apiFetch<Record<string, unknown>>("/me");

    expect(me).toMatchObject({ login: "worker", firstName: "Wade", address: { postalCode: "10115" } });
    expect(me).not.toHaveProperty("password");
  });

  it("lists only the caller's loans with their lines", async () => {
    const loans = await apiFetch<{ id: number; lines: { modelName: string }[] }[]>("/me/loans");

    expect(loans.map((loan) => loan.id)).toEqual([1]);
    expect(loans[0].lines.length).toBeGreaterThan(0);
  });

  it("changes the password so the new one logs in", async () => {
    await apiFetch("/me/password", { method: "POST", body: { currentPassword: "password", newPassword: "newpass123" } });

    await expect(apiFetch("/auth/login", { method: "POST", body: { login: "worker", password: "newpass123" } })).resolves.toBeDefined();
    await expect(apiFetch("/auth/login", { method: "POST", body: { login: "worker", password: "password" } })).rejects.toMatchObject({ status: 401 });
  });

  it("rejects a wrong current password with 400", async () => {
    await expect(
      apiFetch("/me/password", { method: "POST", body: { currentPassword: "wrong", newPassword: "newpass123" } }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("rejects a too short new password with 400", async () => {
    await expect(
      apiFetch("/me/password", { method: "POST", body: { currentPassword: "password", newPassword: "short" } }),
    ).rejects.toMatchObject({ status: 400 });
  });
});

describe("worker role limits", () => {
  it.each(["/loans", "/loans/1", "/loans/overdue", "/users", "/operations", "/items", "/stock/low"])("forbids GET %s", async (path) => {
    await expect(apiFetch(path)).rejects.toMatchObject({ status: 403 });
  });

  it("forbids item writes", async () => {
    await expect(apiFetch("/items", { method: "POST", body: {} })).rejects.toMatchObject({ status: 403 });
  });

  it("allows stock and categories", async () => {
    await expect(apiFetch("/stock")).resolves.toBeDefined();
    await expect(apiFetch("/categories")).resolves.toBeDefined();
  });

  it("does not expose other workers' loans", async () => {
    db.users.push({ ...db.users[2], id: 9, login: "other", firstName: "Olga" });
    db.loans.push({ ...db.loans[0], id: 7, borrowerId: 9 });

    const loans = await apiFetch<{ id: number }[]>("/me/loans");

    expect(loans.map((loan) => loan.id)).toEqual([1]);
  });
});
