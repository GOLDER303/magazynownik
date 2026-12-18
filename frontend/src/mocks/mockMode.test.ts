import { describe, expect, it } from "vitest";
import { resolveMockMode } from "./mockMode";

describe("resolveMockMode", () => {
  it("defaults to missing in dev", () => {
    expect(resolveMockMode(undefined, true)).toBe("missing");
  });

  it("defaults to none in production builds", () => {
    expect(resolveMockMode(undefined, false)).toBe("none");
  });

  it.each(["missing", "all", "none"] as const)("lets an explicit %s win in both builds", (explicitMode) => {
    expect(resolveMockMode(explicitMode, true)).toBe(explicitMode);
    expect(resolveMockMode(explicitMode, false)).toBe(explicitMode);
  });
});
