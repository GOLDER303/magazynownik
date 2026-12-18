import { describe, expect, it } from "vitest";
import type { ItemResponse } from "./api";
import {
  EMPTY_ITEM_VALUES,
  getItemFormRules,
  getItemFormValues,
  toItemCreateRequest,
  toItemUpdateRequest,
  validateItemValues,
  type ItemFormValues,
  type ItemModelRules,
} from "./itemForm";

const LAPTOP_RULES: ItemModelRules = { kind: "serializable", unitSymbol: "pcs", allowsFraction: false };
const DRILL_RULES: ItemModelRules = { kind: "returnable", unitSymbol: "pcs", allowsFraction: false };
const SAND_RULES: ItemModelRules = { kind: "consumable", unitSymbol: "kg", allowsFraction: true };

const STORED_DRILL: ItemResponse = {
  id: 2,
  itemModelId: 2,
  sectionId: 3,
  serialNumber: "DR-1",
  quantity: 4,
  isActive: true,
  version: 5,
  createdAt: "2026-01-02T08:00:00",
};

// Valid form values merged with overrides.
function createValues(overrides: Partial<ItemFormValues>): ItemFormValues {
  return { ...EMPTY_ITEM_VALUES, itemModelId: "2", sectionId: "3", quantity: "1", ...overrides };
}

describe("getItemFormRules", () => {
  it("requires a serial and locks quantity 1 for a serializable model", () => {
    expect(getItemFormRules("serializable")).toEqual({ isSerialShown: true, isSerialRequired: true, isQuantityLocked: true });
  });

  it("makes the serial optional for a returnable model", () => {
    expect(getItemFormRules("returnable")).toEqual({ isSerialShown: true, isSerialRequired: false, isQuantityLocked: false });
  });

  it("hides the serial for a consumable model", () => {
    expect(getItemFormRules("consumable")).toEqual({ isSerialShown: false, isSerialRequired: false, isQuantityLocked: false });
  });
});

describe("validateItemValues", () => {
  it("requires model and section", () => {
    expect(validateItemValues(EMPTY_ITEM_VALUES, undefined, true)).toMatchObject({
      itemModelId: "Wybierz model",
      sectionId: "Wybierz sekcję",
    });
  });

  it("requires a serial number for a serializable model only", () => {
    expect(validateItemValues(createValues({ serialNumber: " " }), LAPTOP_RULES, true)).toEqual({ serialNumber: "Podaj numer seryjny" });
    expect(validateItemValues(createValues({ serialNumber: "" }), DRILL_RULES, true)).toEqual({});
  });

  it("refuses an edited quantity below the quantity on loan", () => {
    expect(validateItemValues(createValues({ quantity: "1" }), DRILL_RULES, false, 2).quantity).toBe(
      "Ilość nie może być mniejsza niż wypożyczona (2)",
    );
    expect(validateItemValues(createValues({ quantity: "2" }), DRILL_RULES, false, 2)).toEqual({});
  });

  it("rejects decimals in an integer unit and accepts them in a fractional one", () => {
    expect(validateItemValues(createValues({ quantity: "1,5" }), DRILL_RULES, true)).toEqual({
      quantity: "Jednostka pcs nie dopuszcza ułamków",
    });
    expect(validateItemValues(createValues({ quantity: "1,5" }), SAND_RULES, true)).toEqual({});
  });

  it("checks the quantity is a positive number with at most 3 decimals", () => {
    expect(validateItemValues(createValues({ quantity: "" }), DRILL_RULES, true).quantity).toBe("Podaj ilość");
    expect(validateItemValues(createValues({ quantity: "abc" }), DRILL_RULES, true).quantity).toBe("Ilość musi być liczbą");
    expect(validateItemValues(createValues({ quantity: "-1" }), DRILL_RULES, true).quantity).toBe("Ilość nie może być ujemna");
    expect(validateItemValues(createValues({ quantity: "0" }), DRILL_RULES, true).quantity).toBe("Ilość musi być większa od zera");
    expect(validateItemValues(createValues({ quantity: "0" }), DRILL_RULES, false)).toEqual({});
    expect(validateItemValues(createValues({ quantity: "1,2345" }), SAND_RULES, true).quantity).toBe(
      "Ilość: maksymalnie 3 miejsca po przecinku",
    );
    expect(validateItemValues(createValues({ quantity: "1234567890" }), DRILL_RULES, true).quantity).toBe(
      "Ilość: maksymalnie 9 cyfr przed przecinkiem",
    );
  });
});

describe("toItemCreateRequest", () => {
  it("sends quantity 1 and the trimmed serial for a serializable model", () => {
    expect(toItemCreateRequest(createValues({ itemModelId: "1", serialNumber: " LT-9 ", quantity: "3" }), LAPTOP_RULES)).toEqual({
      itemModelId: 1,
      sectionId: 3,
      serialNumber: "LT-9",
      quantity: 1,
    });
  });

  it("drops the serial of a consumable and parses a decimal comma", () => {
    expect(toItemCreateRequest(createValues({ serialNumber: "X", quantity: "2,5" }), SAND_RULES)).toEqual({
      itemModelId: 2,
      sectionId: 3,
      serialNumber: null,
      quantity: 2.5,
    });
  });

  it("sends null for an empty optional serial", () => {
    expect(toItemCreateRequest(createValues({ serialNumber: "" }), DRILL_RULES).serialNumber).toBeNull();
  });
});

describe("toItemUpdateRequest", () => {
  it("sends only changed fields plus the version", () => {
    const editedValues = { ...getItemFormValues(STORED_DRILL), sectionId: "2", quantity: "4" };

    expect(toItemUpdateRequest(editedValues, STORED_DRILL, DRILL_RULES)).toEqual({ sectionId: 2, version: 5 });
  });

  it("sends an empty string to clear the serial and the corrected quantity", () => {
    const editedValues = { ...getItemFormValues(STORED_DRILL), serialNumber: "", quantity: "3" };

    expect(toItemUpdateRequest(editedValues, STORED_DRILL, DRILL_RULES)).toEqual({ serialNumber: "", quantity: 3, version: 5 });
  });
});
