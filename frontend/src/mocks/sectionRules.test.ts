import { describe, expect, it } from "vitest";
import { db } from "./db";
import { getSectionPlacement, validateSectionNesting } from "./sectionRules";

const WAREHOUSE_TYPE_ID = 1;
const SHELF_TYPE_ID = 3;

describe("validateSectionNesting", () => {
  it("accepts a root section of a type that can be root", () => {
    expect(validateSectionNesting(db, { parentId: null, sectionTypeId: WAREHOUSE_TYPE_ID })).toBeUndefined();
  });

  it("rejects a root section of a type that cannot be root", () => {
    expect(validateSectionNesting(db, { parentId: null, sectionTypeId: SHELF_TYPE_ID })).toBe(
      "Ten typ sekcji nie może być sekcją główną",
    );
  });

  it("accepts an allowed parent and child type pair", () => {
    expect(validateSectionNesting(db, { parentId: 2, sectionTypeId: SHELF_TYPE_ID })).toBeUndefined();
  });

  it("rejects a type that is not allowed in the parent type", () => {
    expect(validateSectionNesting(db, { parentId: 1, sectionTypeId: SHELF_TYPE_ID })).toBe(
      "Sekcja typu Shelf nie może znajdować się w sekcji typu Warehouse",
    );
  });

  it("rejects moving a section under its own descendant", () => {
    db.sectionTypeParents.push({ childTypeId: WAREHOUSE_TYPE_ID, parentTypeId: SHELF_TYPE_ID });

    expect(validateSectionNesting(db, { id: 1, parentId: 3, sectionTypeId: WAREHOUSE_TYPE_ID, previousParentId: null })).toBe(
      "Przeniesienie utworzyłoby cykl w drzewie sekcji",
    );
  });

  it("skips the cycle check when the parent stays the same", () => {
    expect(
      validateSectionNesting(db, { id: 3, parentId: 2, sectionTypeId: SHELF_TYPE_ID, previousParentId: 2 }),
    ).toBeUndefined();
  });
});

describe("getSectionPlacement", () => {
  it("computes depth and path from the root", () => {
    expect(getSectionPlacement(db.sections, 3)).toEqual({ depth: 2, path: "Main Warehouse > Room A > Shelf A1" });
    expect(getSectionPlacement(db.sections, 1)).toEqual({ depth: 0, path: "Main Warehouse" });
  });
});
