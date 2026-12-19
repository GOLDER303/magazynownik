import { beforeEach, describe, expect, it } from "vitest";
import { apiFetch } from "../../api/client";
import { setToken } from "../../api/token";
import { db } from "../db";
import { createFakeJwt } from "../jwt";

type SectionResponse = { id: number; parentId: number | null; name: string; depth: number; path: string; sectionTypeCode: string };

beforeEach(() => {
  setToken(createFakeJwt("warehouseman", Math.floor(Date.now() / 1000) + 3600), false);
});

describe("mock sections", () => {
  it("lists the seed tree with depth and path", async () => {
    const sections = await apiFetch<SectionResponse[]>("/sections");

    expect(sections.map((section) => [section.name, section.depth, section.path])).toEqual([
      ["Main Warehouse", 0, "Main Warehouse"],
      ["Room A", 1, "Main Warehouse > Room A"],
      ["Shelf A1", 2, "Main Warehouse > Room A > Shelf A1"],
    ]);
    expect(sections[0]).toMatchObject({ sectionTypeId: 1, sectionTypeCode: "warehouse", sectionTypeName: "Warehouse", isActive: true });
  });

  it("creates a section under an allowed parent", async () => {
    const createdSection = await apiFetch<SectionResponse>("/sections", {
      method: "POST",
      body: { parentId: 2, name: "Shelf A2", sectionTypeId: 3 },
    });

    expect(createdSection).toMatchObject({ id: 4, path: "Main Warehouse > Room A > Shelf A2", depth: 2 });
  });

  it("rejects a root section of a non-root type with the trigger message", async () => {
    await expect(apiFetch("/sections", { method: "POST", body: { name: "Półka", sectionTypeId: 3 } })).rejects.toMatchObject({
      status: 400,
      message: "Ten typ sekcji nie może być sekcją główną",
    });
  });

  it("rejects invalid nesting with the trigger message", async () => {
    await expect(
      apiFetch("/sections", { method: "POST", body: { parentId: 1, name: "Półka", sectionTypeId: 3 } }),
    ).rejects.toMatchObject({ status: 400, message: "Sekcja typu Shelf nie może znajdować się w sekcji typu Warehouse" });
  });

  it("rejects moving a section under its descendant", async () => {
    db.sectionTypeParents.push({ childTypeId: 1, parentTypeId: 3 });

    await expect(apiFetch("/sections/1", { method: "PATCH", body: { parentId: 3 } })).rejects.toMatchObject({
      status: 400,
      message: "Przeniesienie utworzyłoby cykl w drzewie sekcji",
    });
  });

  it("refuses to delete a section with children and deletes a leaf", async () => {
    await expect(apiFetch("/sections/2", { method: "DELETE" })).rejects.toMatchObject({
      status: 409,
      message: "Sekcja zawiera podsekcje lub przedmioty",
    });
    db.items = db.items.filter((item) => item.sectionId !== 3);
    await expect(apiFetch("/sections/3", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("refuses to delete a section holding items", async () => {
    await expect(apiFetch("/sections/3", { method: "DELETE" })).rejects.toMatchObject({ status: 409 });
  });
});
