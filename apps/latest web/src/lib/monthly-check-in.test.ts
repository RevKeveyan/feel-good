import { describe, expect, it } from "vitest";
import {
  MONTHLY_CHECK_IN_EMERGENCY_DISCLAIMER,
  MONTHLY_CHECK_IN_SCORE_SCALES,
  getMonthlyCheckInFlags,
  validateMonthlyCheckIn,
  type MonthlyCheckInResponses,
} from "./monthly-check-in";

const valid: MonthlyCheckInResponses = {
  overall_wellbeing: 5, energy: 5, sleep_quality: 5, stress: 5,
  symptom_change: "No noticeable change", changed_areas: ["No notable changes"],
  adherence: "Most days", medication_changes: "no", unwanted_effects: "no",
  biggest_win: "More regular sleep", concerns: "None",
  support_request: "No, I am happy with my current plan",
};

describe("monthly check-in", () => {
  it("accepts complete answers and optional symptom details", () => {
    expect(validateMonthlyCheckIn(valid)).toEqual([]);
    expect(validateMonthlyCheckIn({ ...valid, symptom_details: "" })).toEqual([]);
    expect(getMonthlyCheckInFlags(valid)).toEqual([]);
  });
  for (const key of ["overall_wellbeing", "energy", "sleep_quality", "stress"] as const) {
    it(`validates ${key} bounds and finite numeric values`, () => {
      for (const value of [0, 5, 10]) expect(validateMonthlyCheckIn({ ...valid, [key]: value })).toEqual([]);
      for (const value of [-1, 11, NaN, Infinity, -Infinity, "5", null]) {
        expect(validateMonthlyCheckIn({ ...valid, [key]: value } as MonthlyCheckInResponses)).not.toEqual([]);
      }
    });
  }
  it("keeps high stress adverse, never an improvement", () => {
    expect(MONTHLY_CHECK_IN_SCORE_SCALES.stress).toEqual({
      min: 0, max: 10, low: "no stress", high: "extreme stress", higherIsBetter: false,
    });
    expect(getMonthlyCheckInFlags({ ...valid, stress: 10 })).toEqual([]);
  });
  it("requires every nonoptional response", () => {
    for (const key of Object.keys(valid) as (keyof MonthlyCheckInResponses)[]) {
      const incomplete: Partial<MonthlyCheckInResponses> = { ...valid };
      delete incomplete[key];
      expect(validateMonthlyCheckIn(incomplete).some(error => error.startsWith(`${key}:`))).toBe(true);
    }
    expect(validateMonthlyCheckIn({})).not.toEqual([]);
  });
  it("rejects blank reflection answers and invalid selections", () => {
    for (const key of ["biggest_win", "concerns"] as const) {
      expect(validateMonthlyCheckIn({ ...valid, [key]: "  " })).not.toEqual([]);
    }
    for (const key of ["symptom_change", "adherence", "support_request", "medication_changes", "unwanted_effects"] as const) {
      expect(validateMonthlyCheckIn({ ...valid, [key]: "invalid" } as MonthlyCheckInResponses)).not.toEqual([]);
    }
    for (const changed_areas of [[], ["unknown"], ["No notable changes", "Skin or hair"], ["Skin or hair", "Skin or hair"]]) {
      expect(validateMonthlyCheckIn({ ...valid, changed_areas })).not.toEqual([]);
    }
  });
  it("requires details for medication changes and unwanted effects", () => {
    expect(validateMonthlyCheckIn({ ...valid, medication_changes: "yes" })).toContain("medication_change_details: describe the medication or supplement change.");
    expect(validateMonthlyCheckIn({ ...valid, unwanted_effects: "yes" })).toContain("unwanted_effect_details: describe the unwanted effects.");
    expect(validateMonthlyCheckIn({ ...valid, medication_changes: "yes", medication_change_details: "Stopped magnesium", unwanted_effects: "yes", unwanted_effect_details: "Nausea" })).toEqual([]);
  });
  it.each(["Somewhat worsened", "Significantly worsened"] as const)("flags %s factually", symptom_change => {
    expect(getMonthlyCheckInFlags({ ...valid, symptom_change })).toEqual([
      `Symptoms reported as ${symptom_change.toLowerCase()}.`,
    ]);
  });
  it.each(["Significantly improved", "Somewhat improved", "No noticeable change"] as const)("does not flag %s as worsening", symptom_change => {
    expect(getMonthlyCheckInFlags({ ...valid, symptom_change })).toEqual([]);
  });
  it("flags each safety response independently", () => {
    expect(getMonthlyCheckInFlags({ ...valid, symptom_details: "New pain" })).toEqual(["New, worsening or significant symptom details provided."]);
    expect(getMonthlyCheckInFlags({ ...valid, symptom_details: "  " })).toEqual([]);
    expect(getMonthlyCheckInFlags({ ...valid, medication_changes: "yes" })).toEqual(["Medication or supplement changes reported."]);
    expect(getMonthlyCheckInFlags({ ...valid, unwanted_effects: "yes" })).toEqual(["Unwanted effects reported."]);
    expect(getMonthlyCheckInFlags({ ...valid, support_request: "Yes, I have a question" })).toEqual(["Practitioner question reported."]);
    expect(getMonthlyCheckInFlags({ ...valid, support_request: "Yes, I would like to book a review" })).toEqual(["Practitioner review requested."]);
  });
  it("retains simultaneous flags", () => {
    expect(getMonthlyCheckInFlags({ ...valid, symptom_change: "Significantly worsened",
      symptom_details: "New pain", medication_changes: "yes", unwanted_effects: "yes",
      support_request: "Yes, I would like to book a review",
    })).toHaveLength(5);
  });
  it("preserves the exact source emergency disclaimer", () => {
    expect(MONTHLY_CHECK_IN_EMERGENCY_DISCLAIMER).toBe("Important: This form is for routine monitoring and is not monitored for emergencies. Seek urgent medical care for severe or rapidly worsening symptoms.");
  });
});
