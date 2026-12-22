import { afterEach, expect, test, vi } from "vitest";
import { ageInDays, checkStages, defaultStages, levelOf, stageOf, toTime } from "../../src/age.js";

const day = 86_400_000;
afterEach(() => vi.restoreAllMocks());

test("reads dates, ISO strings and timestamps the same way", () => {
  const iso = "2026-11-01T00:00:00.000Z";
  expect(toTime(iso)).toBe(Date.parse(iso));
  expect(toTime(new Date(iso))).toBe(Date.parse(iso));
  expect(toTime(Date.parse(iso))).toBe(Date.parse(iso));
});

test("a missing date is quiet and clean", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  for (const value of [null, undefined, ""]) expect(ageInDays(toTime(value), 5 * day)).toBe(0);
  expect(warn).not.toHaveBeenCalled();
});

test("a bad date warns and is clean", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  expect(toTime("yesterday-ish")).toBeNull();
  expect(toTime(new Date("nope"))).toBeNull();
  expect(warn).toHaveBeenCalledTimes(2);
});

test("a future date is clean", () => {
  expect(ageInDays(10 * day, 5 * day)).toBe(0);
});

test("stages begin on their exact day", () => {
  const at = (days: number) => stageOf(days, defaultStages);
  expect([0, 6.9, 7, 29.9, 30, 60, 89.9, 90, 5000].map(at)).toEqual([0, 0, 1, 1, 2, 3, 3, 4, 4]);
});

test("level rises from zero to one", () => {
  expect(levelOf(6.9, defaultStages)).toBe(0);
  expect(levelOf(7, defaultStages)).toBeCloseTo(0.3);
  expect(levelOf(90, defaultStages)).toBe(1);
  expect(levelOf(900, defaultStages)).toBe(1);
  expect(levelOf(5, [5, 5, 5, 5])).toBe(1);
});

test("bad stages warn and fall back", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  expect(checkStages([30, 7, 60, 90])).toBe(defaultStages);
  expect(checkStages([0, 1, 2, 3])).toBe(defaultStages);
  expect(checkStages([1, 2, 3, NaN])).toBe(defaultStages);
  expect(warn).toHaveBeenCalledTimes(3);
  expect(checkStages([1, 2, 3, 4])).toEqual([1, 2, 3, 4]);
});
