import { describe, expect, it } from "vitest";
import { decodeJwtPayload } from "../api/jwt";
import { createFakeJwt } from "./jwt";

describe("fake jwt", () => {
  it("decodes sub and exp of a token it created", () => {
    const fakeToken = createFakeJwt("worker", 1_900_000_000);

    expect(decodeJwtPayload(fakeToken)).toEqual({ sub: "worker", exp: 1_900_000_000 });
  });

  it("decodes sub of a signed backend token", () => {
    const backendToken =
      "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ3YXJlaG91c2VtYW4iLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MTcwMDAwMzYwMH0.c2lnbmF0dXJl";

    expect(decodeJwtPayload(backendToken)).toMatchObject({ sub: "warehouseman", exp: 1_700_003_600 });
  });

  it("returns null for a malformed token", () => {
    expect(decodeJwtPayload("abc")).toBeNull();
  });
});
