import { describe, expect, it } from "vitest";
import {
  buildIntakeSummary,
  getIntakeSafetyFlags,
  isIntakeFieldVisible,
  validateCompleteIntake,
  validateIntakeResponseShapes,
} from "./clinical-intake";
import { INTAKE_FIELD_LOOKUP } from "./clinical-intake";

describe("clinical intake rules", () => {
  it("shows menstrual questions for relevant clients without inventing an age threshold", () => {
    const field = INTAKE_FIELD_LOOKUP.get("menstrual_periods")!;
    expect(isIntakeFieldVisible(field, { sex_assigned_at_birth: "Female" })).toBe(true);
    expect(isIntakeFieldVisible(field, { sex_assigned_at_birth: "Male" })).toBe(false);
    expect(isIntakeFieldVisible(field, { sex_assigned_at_birth: "Male", health_focus: ["Menstrual health"] })).toBe(true);
  });

  it("shows menopause questions only when that focus is selected", () => {
    const field = INTAKE_FIELD_LOOKUP.get("menopause_symptoms")!;
    expect(isIntakeFieldVisible(field, { health_focus: ["Perimenopause & menopause"] })).toBe(true);
    expect(isIntakeFieldVisible(field, { sex_assigned_at_birth: "Female" })).toBe(false);
  });

  it("honours ancestor conditions for nested follow-ups", () => {
    const field = INTAKE_FIELD_LOOKUP.get("contraception_type")!;
    expect(isIntakeFieldVisible(field, { sex_assigned_at_birth: "Female", contraception: "Yes" })).toBe(true);
    expect(isIntakeFieldVisible(field, { sex_assigned_at_birth: "Male", contraception: "Yes" })).toBe(false);
    expect(isIntakeFieldVisible(field, { sex_assigned_at_birth: "Female", contraception: "No" })).toBe(false);
  });

  it("requires electronic consent and signature on final submission", () => {
    const errors = validateCompleteIntake({});
    expect(errors.filter((error) => error.includes("required for consent and signature"))).toHaveLength(6);
    expect(validateCompleteIntake({ information_accuracy: ["I confirm that the information provided in this intake form is accurate and complete to the best of my knowledge."], privacy_acknowledgement: ["I acknowledge that I have read and understood The Feel Good Society's Privacy Policy and understand how my personal and health information will be handled."], informed_consent: ["I understand the nature and limitations of naturopathic healthcare and consent to receiving the services I have requested."], full_name: "Test Client", signature: "Test Client", date: "2026-11-27" }).some((error) => error.includes("required for consent and signature"))).toBe(false);
  });

  it("validates field shapes and scale bounds", () => {
    expect(validateIntakeResponseShapes({ stress_rating: 10, health_focus: ["Sleep"] })).toEqual([]);
    expect(validateIntakeResponseShapes({ stress_rating: 11 })).not.toEqual([]);
    expect(validateIntakeResponseShapes({ health_focus: ["Invented"] })).not.toEqual([]);
    expect(validateIntakeResponseShapes({ email_address: "not-an-email" })).not.toEqual([]);
    expect(validateIntakeResponseShapes({ unknown_field: "value" })).not.toEqual([]);
  });

  it("flags explicit safety concerns without diagnosis", () => {
    expect(getIntakeSafetyFlags({ allergies: "Yes", pregnant: "Unsure", symptoms_heart: ["Chest discomfort"] })).toEqual([
      "Allergies or previous reactions reported.",
      "Pregnancy answer: Unsure.",
      "Chest discomfort reported in current symptoms.",
    ]);
    expect(getIntakeSafetyFlags({ stress_rating: 10 })).toEqual([]);
  });

  it("builds a factual practitioner summary", () => {
    expect(buildIntakeSummary({ first_name: "Sam", current_support: "More energy", health_focus: ["Sleep"] })).toEqual([
      "Client: Sam",
      "Main support request: More energy",
      "Health focus: Sleep",
    ]);
  });
});
