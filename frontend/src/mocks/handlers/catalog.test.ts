import { beforeEach, describe, expect, it } from "vitest";
import { apiFetch } from "../../api/client";
import { setToken } from "../../api/token";
import { createFakeJwt } from "../jwt";

beforeEach(() => {
  setToken(createFakeJwt("warehouseman", Math.floor(Date.now() / 1000) + 3600), false);
});

describe("mock units", () => {
  it("lists seed units and rejects a duplicate symbol with 409", async () => {
    const units = await apiFetch<{ symbol: string }[]>("/units");

    expect(units.map((unit) => unit.symbol)).toEqual(["pcs", "kg", "box"]);
    await expect(apiFetch("/units", { method: "POST", body: { symbol: "kg", name: "Other" } })).rejects.toMatchObject({
      status: 409,
    });
  });

  it("defaults flags on create and refuses to delete a unit used by a model", async () => {
    const createdUnit = await apiFetch("/units", { method: "POST", body: { symbol: "m", name: "Metr" } });

    expect(createdUnit).toEqual({ id: 4, symbol: "m", name: "Metr", allowsFraction: false, isActive: true });
    await expect(apiFetch("/units/1", { method: "DELETE" })).rejects.toMatchObject({ status: 409 });
  });
});

describe("mock categories", () => {
  it("creates a child category and rejects a duplicate name under the same parent", async () => {
    const createdCategory = await apiFetch("/categories", { method: "POST", body: { parentId: 2, name: "Elektronarzędzia" } });

    expect(createdCategory).toMatchObject({ id: 4, parentId: 2, name: "Elektronarzędzia", isActive: true });
    await expect(
      apiFetch("/categories", { method: "POST", body: { parentId: 2, name: "Elektronarzędzia" } }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("rejects a parent that would create a cycle with 409 and keeps parent when parentId is null", async () => {
    await apiFetch("/categories", { method: "POST", body: { parentId: 2, name: "Child" } });

    await expect(apiFetch("/categories/2", { method: "PATCH", body: { parentId: 4 } })).rejects.toMatchObject({ status: 409 });
    const patchedCategory = await apiFetch("/categories/4", { method: "PATCH", body: { parentId: null, name: "Renamed" } });
    expect(patchedCategory).toMatchObject({ parentId: 2, name: "Renamed" });
  });

  it("refuses to delete a category with children or models", async () => {
    await apiFetch("/categories", { method: "POST", body: { parentId: 2, name: "Child" } });

    await expect(apiFetch("/categories/2", { method: "DELETE" })).rejects.toMatchObject({ status: 409 });
    await expect(apiFetch("/categories/1", { method: "DELETE" })).rejects.toMatchObject({ status: 409 });
    await expect(apiFetch("/categories/4", { method: "DELETE" })).resolves.toBeUndefined();
  });
});

describe("mock section types", () => {
  it("creates a type, rejects a duplicate code and refuses to delete a used type", async () => {
    const createdType = await apiFetch("/section-types", { method: "POST", body: { code: "box", name: "Pudełko" } });

    expect(createdType).toEqual({ id: 4, code: "box", name: "Pudełko", canBeRoot: false, isActive: true });
    await expect(apiFetch("/section-types", { method: "POST", body: { code: "box", name: "X" } })).rejects.toMatchObject({
      status: 409,
    });
    await expect(apiFetch("/section-types/1", { method: "DELETE" })).rejects.toMatchObject({ status: 409 });
  });
});

describe("mock item models", () => {
  const modelBody = { categoryId: 1, name: "Monitor", shortName: "MON", kind: "serializable", unitId: 1 };

  it("lists seed models", async () => {
    const models = await apiFetch<{ name: string; minQuantity: number }[]>("/item-models");

    expect(models.map((model) => model.name)).toEqual(["Laptop", "Cordless Drill", "Work Gloves"]);
    expect(models[0].minQuantity).toBe(2);
  });

  it("rejects duplicate name and short name with 409", async () => {
    await expect(apiFetch("/item-models", { method: "POST", body: { ...modelBody, name: "Laptop" } })).rejects.toMatchObject({
      status: 409,
    });
    await expect(apiFetch("/item-models", { method: "POST", body: { ...modelBody, shortName: "DRILL" } })).rejects.toMatchObject({
      status: 409,
    });
  });

  it("rejects negative, too precise or too large min quantity and unknown kind with 400", async () => {
    for (const badFields of [{ minQuantity: -1 }, { minQuantity: 1.2345 }, { minQuantity: 1_000_000_000 }, { kind: "other" }]) {
      await expect(apiFetch("/item-models", { method: "POST", body: { ...modelBody, ...badFields } })).rejects.toMatchObject({
        status: 400,
      });
    }
  });

  it("returns 404 for an unknown category or unit", async () => {
    await expect(apiFetch("/item-models", { method: "POST", body: { ...modelBody, categoryId: 99 } })).rejects.toMatchObject({
      status: 404,
    });
    await expect(apiFetch("/item-models", { method: "POST", body: { ...modelBody, unitId: 99 } })).rejects.toMatchObject({
      status: 404,
    });
  });

  it("clears the description with an empty string", async () => {
    const patchedModel = await apiFetch("/item-models/1", { method: "PATCH", body: { description: "" } });

    expect(patchedModel).toMatchObject({ id: 1, description: null, name: "Laptop" });
  });
});
