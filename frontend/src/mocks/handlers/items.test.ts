import { beforeEach, describe, expect, it } from "vitest";
import { apiFetch } from "../../api/client";
import { setToken } from "../../api/token";
import { db } from "../db";
import { createFakeJwt } from "../jwt";

type ItemResponse = {
  id: number;
  itemModelId: number;
  sectionId: number;
  serialNumber: string | null;
  quantity: number;
  isActive: boolean;
  version: number;
};

// Signs requests in as the given seed login.
function signInAs(login: string) {
  setToken(createFakeJwt(login, Math.floor(Date.now() / 1000) + 3600), false);
}

// Creates an item through the mock API.
function createItem(body: Record<string, unknown>) {
  return apiFetch<ItemResponse>("/items", { method: "POST", body });
}

beforeEach(() => signInAs("warehouseman"));

describe("mock items", () => {
  it("lists items filtered by model, section and active flag", async () => {
    db.items[2].isActive = false;

    expect((await apiFetch<ItemResponse[]>("/items")).map((item) => item.id)).toEqual([1, 2, 3]);
    expect((await apiFetch<ItemResponse[]>("/items?sectionId=3")).map((item) => item.id)).toEqual([1, 2]);
    expect((await apiFetch<ItemResponse[]>("/items?itemModelId=2")).map((item) => item.id)).toEqual([2]);
    expect((await apiFetch<ItemResponse[]>("/items?active=false")).map((item) => item.id)).toEqual([3]);
  });

  it("returns one item with its version", async () => {
    expect(await apiFetch<ItemResponse>("/items/1")).toMatchObject({ id: 1, serialNumber: "LT-2025-001", version: 0 });
    await expect(apiFetch("/items/99")).rejects.toMatchObject({ status: 404 });
  });

  it("creates a serialized item as active with version 0", async () => {
    const createdItem = await createItem({ itemModelId: 1, sectionId: 3, serialNumber: "LT-2025-002", quantity: 1 });

    expect(createdItem).toMatchObject({ id: 4, serialNumber: "LT-2025-002", quantity: 1, isActive: true, version: 0 });
  });

  it("requires a serial number for a serializable model", async () => {
    await expect(createItem({ itemModelId: 1, sectionId: 3, serialNumber: " ", quantity: 1 })).rejects.toMatchObject({
      status: 400,
      message: "Numer seryjny jest wymagany dla tego modelu",
    });
  });

  it("rejects a serial number on a consumable", async () => {
    await expect(createItem({ itemModelId: 3, sectionId: 3, serialNumber: "X-1", quantity: 1 })).rejects.toMatchObject({
      status: 400,
      message: "Materiał zużywalny nie może mieć numeru seryjnego",
    });
  });

  it("requires quantity 1 for a serializable model and whole numbers for an integer unit", async () => {
    await expect(createItem({ itemModelId: 1, sectionId: 3, serialNumber: "LT-9", quantity: 2 })).rejects.toMatchObject({ status: 400 });
    await expect(createItem({ itemModelId: 2, sectionId: 2, quantity: 1.5 })).rejects.toMatchObject({ status: 400 });
    await expect(createItem({ itemModelId: 2, sectionId: 2, quantity: -1 })).rejects.toMatchObject({ status: 400 });
  });

  it("refuses a duplicate serial number of the same model", async () => {
    await expect(createItem({ itemModelId: 1, sectionId: 2, serialNumber: "LT-2025-001", quantity: 1 })).rejects.toMatchObject({
      status: 409,
      message: "Item with this serial number already exists for this model",
    });
  });

  it("refuses a second stock row without serial for the same model and section", async () => {
    await expect(createItem({ itemModelId: 2, sectionId: 3, quantity: 1 })).rejects.toMatchObject({
      status: 409,
      message: "Item stock for this model already exists in this section",
    });
    await expect(createItem({ itemModelId: 2, sectionId: 3, serialNumber: "DR-1", quantity: 1 })).resolves.toMatchObject({ id: 4 });
  });

  it("returns 404 for an unknown model or section", async () => {
    await expect(createItem({ itemModelId: 99, sectionId: 3, quantity: 1 })).rejects.toMatchObject({ status: 404 });
    await expect(createItem({ itemModelId: 2, sectionId: 99, quantity: 1 })).rejects.toMatchObject({ status: 404 });
  });

  it("updates fields with a matching version and bumps it", async () => {
    const updatedItem = await apiFetch<ItemResponse>("/items/2", { method: "PATCH", body: { sectionId: 2, quantity: 5, version: 0 } });

    expect(updatedItem).toMatchObject({ sectionId: 2, quantity: 5, version: 1 });
  });

  it("clears an optional serial number with an empty string", async () => {
    await createItem({ itemModelId: 2, sectionId: 2, serialNumber: "DR-1", quantity: 1 });

    const updatedItem = await apiFetch<ItemResponse>("/items/4", { method: "PATCH", body: { serialNumber: "", version: 0 } });

    expect(updatedItem.serialNumber).toBeNull();
  });

  it("requires the version and refuses a stale one", async () => {
    await expect(apiFetch("/items/2", { method: "PATCH", body: { quantity: 5 } })).rejects.toMatchObject({ status: 400 });
    await expect(apiFetch("/items/2", { method: "PATCH", body: { quantity: 5, version: 3 } })).rejects.toMatchObject({
      status: 409,
      message: "Item was modified by another user",
    });
  });

  it("refuses to withdraw an item on loan and withdraws a free one", async () => {
    await expect(apiFetch("/items/1", { method: "PATCH", body: { isActive: false, version: 0 } })).rejects.toMatchObject({
      status: 409,
      message: "Item is on loan",
    });

    const withdrawnItem = await apiFetch<ItemResponse>("/items/3", { method: "PATCH", body: { isActive: false, version: 0 } });
    expect(withdrawnItem).toMatchObject({ isActive: false, version: 1 });
  });

  it("refuses to lower the quantity below the quantity on loan", async () => {
    await expect(apiFetch("/items/2", { method: "PATCH", body: { quantity: 0, version: 0 } })).rejects.toMatchObject({
      status: 409,
      message: expect.stringMatching(/loan/i),
    });
    expect(await apiFetch<ItemResponse>("/items/2", { method: "PATCH", body: { quantity: 1, version: 0 } })).toMatchObject({ quantity: 1 });
  });

  it("refuses item writes for a worker", async () => {
    signInAs("worker");

    await expect(createItem({ itemModelId: 2, sectionId: 2, quantity: 1 })).rejects.toMatchObject({ status: 403 });
  });
});

describe("mock stock", () => {
  it("lists active stock rows and includes withdrawn ones on request", async () => {
    db.items[2].isActive = false;

    const stockRows = await apiFetch<{ itemId: number; qtyAvailable: number }[]>("/stock");
    expect(stockRows.map((stockRow) => [stockRow.itemId, stockRow.qtyAvailable])).toEqual([
      [1, 0],
      [2, 3],
    ]);
    expect(await apiFetch<unknown[]>("/stock?includeInactive=true")).toHaveLength(3);
  });

  it("lists low stock models", async () => {
    const lowStockRows = await apiFetch<{ itemModelId: number; qtyMissing: number }[]>("/stock/low");

    expect(lowStockRows.map((lowRow) => [lowRow.itemModelId, lowRow.qtyMissing])).toEqual([
      [1, 2],
      [3, 2],
    ]);
  });

  it("refuses stock for an admin", async () => {
    signInAs("admin");

    await expect(apiFetch("/stock")).rejects.toMatchObject({ status: 403 });
  });
});
