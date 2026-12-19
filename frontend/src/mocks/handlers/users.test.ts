import { describe, expect, it } from "vitest";
import { apiFetch } from "../../api/client";
import { setToken } from "../../api/token";
import { createFakeJwt } from "../jwt";

type UserResponse = {
  id: number;
  login: string;
  firstName: string;
  role: string;
  isActive: boolean;
  address: { postalCode: string; city: { name: string } };
};

// Signs the next requests in as the given seed login.
function signInAs(login: string) {
  setToken(createFakeJwt(login, Math.floor(Date.now() / 1000) + 3600), false);
}

const NEW_USER_BODY = {
  login: "k.zielinski",
  password: "secret123",
  firstName: "Krzysztof",
  lastName: "Zieliński",
  role: "worker",
  address: { cityId: 1, postalCode: "50-370", street: "Wybrzeże Wyspiańskiego", buildingNumber: "27" },
};

describe("mock users handlers", () => {
  it("lists users with nested addresses and no passwords", async () => {
    signInAs("admin");

    const users = await apiFetch<UserResponse[]>("/users");

    expect(users.map((user) => user.login)).toEqual(["admin", "warehouseman", "worker"]);
    expect(users[0]).toMatchObject({ role: "admin", isActive: true, address: { postalCode: "50-001", city: { name: "Wrocław" } } });
    expect(users[0]).not.toHaveProperty("password");
  });

  it("filters users by role for a warehouseman", async () => {
    signInAs("warehouseman");

    const workers = await apiFetch<UserResponse[]>("/users?role=worker");

    expect(workers.map((user) => user.login)).toEqual(["worker"]);
  });

  it("forbids a worker from listing users", async () => {
    signInAs("worker");

    await expect(apiFetch("/users")).rejects.toMatchObject({ status: 403 });
  });

  it("creates a user who can then log in", async () => {
    signInAs("admin");

    const createdUser = await apiFetch<UserResponse>("/users", { method: "POST", body: NEW_USER_BODY });

    expect(createdUser).toMatchObject({ id: 4, login: "k.zielinski", isActive: true, address: { postalCode: "50-370" } });
    await expect(
      apiFetch("/auth/login", { method: "POST", body: { login: "k.zielinski", password: "secret123" } }),
    ).resolves.toHaveProperty("accessToken");
  });

  it("rejects a taken login with 409", async () => {
    signInAs("admin");

    await expect(
      apiFetch("/users", { method: "POST", body: { ...NEW_USER_BODY, login: "worker" } }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("rejects a user without a password with 400", async () => {
    signInAs("admin");

    await expect(
      apiFetch("/users", { method: "POST", body: { ...NEW_USER_BODY, password: "" } }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("forbids a warehouseman from creating users", async () => {
    signInAs("warehouseman");

    await expect(apiFetch("/users", { method: "POST", body: NEW_USER_BODY })).rejects.toMatchObject({ status: 403 });
  });

  it("patches the password and the address", async () => {
    signInAs("admin");

    const updatedUser = await apiFetch<UserResponse>("/users/3", {
      method: "PATCH",
      body: { password: "nowe-haslo", address: { postalCode: "10117" } },
    });

    expect(updatedUser.address.postalCode).toBe("10117");
    await expect(
      apiFetch("/auth/login", { method: "POST", body: { login: "worker", password: "nowe-haslo" } }),
    ).resolves.toHaveProperty("accessToken");
  });

  it("deactivates a user", async () => {
    signInAs("admin");

    const updatedUser = await apiFetch<UserResponse>("/users/3", { method: "PATCH", body: { isActive: false } });

    expect(updatedUser.isActive).toBe(false);
  });

  it("refuses to deactivate or delete the caller's own account", async () => {
    signInAs("admin");

    await expect(apiFetch("/users/1", { method: "PATCH", body: { isActive: false } })).rejects.toMatchObject({ status: 409 });
    await expect(apiFetch("/users/1", { method: "DELETE" })).rejects.toMatchObject({ status: 409 });
  });

  it("refuses to delete a user referenced by loans", async () => {
    signInAs("admin");

    await expect(apiFetch("/users/3", { method: "DELETE" })).rejects.toMatchObject({ status: 409 });
  });

  it("deletes a user without loans", async () => {
    signInAs("admin");
    const createdUser = await apiFetch<UserResponse>("/users", { method: "POST", body: NEW_USER_BODY });

    await expect(apiFetch(`/users/${createdUser.id}`, { method: "DELETE" })).resolves.toBeUndefined();
    await expect(apiFetch(`/users/${createdUser.id}`)).rejects.toMatchObject({ status: 404 });
  });

  it("rejects changing the own role with a conflict", async () => {
    signInAs("admin");

    await expect(apiFetch("/users/1", { method: "PATCH", body: { role: "worker" } })).rejects.toMatchObject({ status: 409 });
  });
});
