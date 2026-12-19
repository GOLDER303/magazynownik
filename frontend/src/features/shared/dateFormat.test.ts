import { describe, expect, it } from "vitest";
import { formatDate, getDaysOverdueLabel, getDaysBetween, getLocalIsoDate } from "./dateFormat";

describe("dateFormat", () => {
  it("gives the local calendar date as yyyy-mm-dd", () => {
    expect(getLocalIsoDate(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });

  it("formats a date or date-time in Polish order, a dash when missing", () => {
    expect(formatDate("2026-11-19")).toBe("19.11.2026");
    expect(formatDate("2026-01-05T09:00:00")).toBe("05.01.2026");
    expect(formatDate(null)).toBe("—");
  });

  it("counts whole calendar days between two dates", () => {
    expect(getDaysBetween("2026-12-14", "2026-12-18")).toBe(4);
    expect(getDaysBetween("2026-03-28", "2026-03-30")).toBe(2);
    expect(getDaysBetween("2026-12-18", "2026-12-18")).toBe(0);
  });

  it("labels days past the due date with the Polish plural", () => {
    expect(getDaysOverdueLabel(1)).toBe("1 dzień po terminie");
    expect(getDaysOverdueLabel(3)).toBe("3 dni po terminie");
  });
});
