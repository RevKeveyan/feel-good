import { describe, expect, it } from "vitest";
import { matchesClientSearch, matchesDateRange } from "./client-list-filters";
describe("Client list filters", () => {
  it("finds partial names regardless of case and whitespace", () => {
    expect(matchesClientSearch("  SUZ hart  ", "Suzzi Hartery")).toBe(true);
    expect(matchesClientSearch("James", "Suzzi Hartery")).toBe(false);
    expect(matchesClientSearch("", null)).toBe(true);
  });
  it("includes date boundaries using the Australian submission day", () => {
    expect(matchesDateRange("2026-11-27T20:00:00Z", "2026-11-28", "2026-11-28")).toBe(true);
    expect(matchesDateRange("2026-11-27T20:00:00Z", "2026-11-27", "2026-11-27")).toBe(false);
  });
  it("supports open-ended dates and rejects reversed or missing dated records", () => {
    expect(matchesDateRange("2026-11-28T00:00:00Z", "2026-11-27", "")).toBe(true);
    expect(matchesDateRange("2026-11-28T00:00:00Z", "", "2026-11-27")).toBe(false);
    expect(matchesDateRange("2026-11-28T00:00:00Z", "2026-11-29", "2026-11-27")).toBe(false);
    expect(matchesDateRange(null, "2026-11-27", "")).toBe(false);
    expect(matchesDateRange(null, "", "")).toBe(true);
  });
});
