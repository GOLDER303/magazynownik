import { describe, expect, it } from "vitest";
import { formatDate, getLocalIsoDate } from "./dateFormat";

describe("dateFormat", () => {
  it("gives the local calendar date as yyyy-mm-dd", () => {
    expect(getLocalIsoDate(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });

  it("formats a date or date-time in Polish order, a dash when missing", () => {
    expect(formatDate("2026-11-19")).toBe("19.11.2026");
    expect(formatDate("2026-01-05T09:00:00")).toBe("05.01.2026");
    expect(formatDate(null)).toBe("—");
  });
});
