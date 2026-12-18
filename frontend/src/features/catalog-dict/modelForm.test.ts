import { describe, expect, it } from "vitest";
import { EMPTY_MODEL_VALUES, validateModelValues } from "./modelForm";

const VALID_VALUES = { ...EMPTY_MODEL_VALUES, name: "A", shortName: "A", categoryId: "1", unitId: "1" };

function getMinQuantityError(minQuantity: string) {
  return validateModelValues({ ...VALID_VALUES, minQuantity }).minQuantity;
}

describe("validateModelValues min quantity", () => {
  it("accepts a leading separator and a comma", () => {
    expect(getMinQuantityError(",5")).toBeUndefined();
    expect(getMinQuantityError(".5")).toBeUndefined();
    expect(getMinQuantityError("2,5")).toBeUndefined();
  });

  it("accepts up to 9 integer digits", () => {
    expect(getMinQuantityError("999999999")).toBeUndefined();
  });

  it("rejects more than 9 integer digits", () => {
    expect(getMinQuantityError("1000000000")).toBe("Min. ilość: maksymalnie 9 cyfr przed przecinkiem");
  });

  it("rejects text and more than 3 decimals", () => {
    expect(getMinQuantityError("abc")).toBe("Min. ilość musi być liczbą");
    expect(getMinQuantityError("1,2345")).toBe("Min. ilość: maksymalnie 3 miejsca po przecinku");
  });
});
