import { describe, expect, it } from "vitest";
import { parseResultLines, importedResultSchema } from "./result-import";

describe("document result review candidates", () => {
  it("reads a reported value, unit and range without inventing a note", () => {
    expect(parseResultLines("Ferritin 18 µg/L 30 - 200 L", "2026-11-12")).toEqual([{ test_name: "Ferritin", value: "18", unit: "µg/L", reference_range: "30 - 200", flag: "low", taken_on: "2026-11-12", practitioner_note: "" }]);
  });
  it("does not turn prose into clinical results", () => {
    expect(parseResultLines("Patient is aged 30 and has fatigue", "2026-11-12")).toEqual([]);
  });
  it("requires a value and test name before applying", () => {
    expect(importedResultSchema.safeParse({ test_name: "", value: "", unit: "", reference_range: "", flag: "normal", taken_on: "2026-11-12", practitioner_note: "" }).success).toBe(false);
  });
});