import { vi } from "vitest";
import { getLocalIsoDate } from "../features/shared/dateFormat";

// Local date shifted from today by whole calendar days.
export function getShiftedIsoDate(dayOffset: number): string {
  const shiftedDate = new Date();
  shiftedDate.setDate(shiftedDate.getDate() + dayOffset);
  return getLocalIsoDate(shiftedDate);
}

// Freezes only Date at local midday so timers keep running.
export function pinTodayToMidday() {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 18, 12, 0, 0));
}

// Restores the real clock.
export function restoreClock() {
  vi.useRealTimers();
}
