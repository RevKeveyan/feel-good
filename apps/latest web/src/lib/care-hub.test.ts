import { describe, expect, it } from "vitest";
import { adherencePercent, canManageCareRecord, latestResults, toggleHabit, type CareResult } from "./care-hub";

describe("supplement adherence", () => {
  it("is the share of planned doses taken over 7 days", () => {
    expect(adherencePercent(2, 7)).toBe(50);
  });
  it("is 0 when there are no supplements", () => {
    expect(adherencePercent(0, 3)).toBe(0);
  });
  it("never exceeds 100", () => {
    expect(adherencePercent(1, 9)).toBe(100);
  });
});

describe("treatment plan habits", () => {
  it("ticks and unticks a daily habit without duplicate completions", () => {
    expect(toggleHabit([0], 1, true)).toEqual([0, 1]);
    expect(toggleHabit([0], 0, true)).toEqual([0]);
    expect(toggleHabit([0, 1], 0, false)).toEqual([1]);
  });
});

describe("latest report", () => {
  it("shows only results from the latest test date", () => {
    const base: CareResult = { id: "old", test_name: "Ferritin", value: "18", unit: "µg/L", reference_range: "30 to 200", flag: "low", taken_on: "2026-10-12", practitioner_note: "" };
    const newest = { ...base, id: "new", taken_on: "2026-11-12" };
    expect(latestResults([newest, base])).toEqual([newest]);
  });
});

describe("care record separation of duties", () => {
  it("blocks practitioners managing their own care records", () => {
    expect(canManageCareRecord("a", "a")).toBe(false);
    expect(canManageCareRecord("a", "b")).toBe(true);
  });
});
