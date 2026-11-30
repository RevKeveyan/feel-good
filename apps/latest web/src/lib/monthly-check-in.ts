export const MONTHLY_CHECK_IN_EMERGENCY_DISCLAIMER =
  "Important: This form is for routine monitoring and is not monitored for emergencies. Seek urgent medical care for severe or rapidly worsening symptoms.";

export const MONTHLY_SYMPTOM_AREAS = [
  "Digestion or bowel habits",
  "Mood or emotional wellbeing",
  "Menstrual cycle or hormonal symptoms",
  "Appetite or weight",
  "Pain or inflammation",
  "Skin or hair",
  "Concentration or brain fog",
  "Other symptoms",
  "No notable changes",
] as const;

export const MONTHLY_ADHERENCE_OPTIONS = [
  "Every day", "Most days", "Some days", "Rarely", "Not at all",
] as const;

export const MONTHLY_SUPPORT_OPTIONS = [
  "No, I am happy with my current plan",
  "Yes, I have a question",
  "Yes, I would like to book a review",
] as const;

export const MONTHLY_SYMPTOM_CHANGE_OPTIONS = [
  "Significantly improved", "Somewhat improved", "No noticeable change",
  "Somewhat worsened", "Significantly worsened",
] as const;

export const MONTHLY_CHECK_IN_QUESTIONS = {
  overall_wellbeing: "How would you rate your overall health and wellbeing this month? (0 = very poor; 10 = excellent)",
  health_markers: "Thinking about the past two weeks, rate each from 0 to 10:",
  energy: "Energy (0 = very low; 10 = excellent)",
  sleep_quality: "Sleep quality (0 = very poor; 10 = excellent)",
  stress: "Stress (0 = no stress; 10 = extreme stress)",
  symptom_change: "Compared with last month, how have your main symptoms changed?",
  changed_areas: "Have you noticed changes in any of these areas? (Select all that apply.)",
  symptom_details: "Please describe any new, worsening or significant symptoms:",
  adherence: "How consistently have you followed your recommended health plan this month?",
  medication_changes_and_unwanted_effects: "Have you started, stopped or changed any medications or supplements, or experienced any unwanted effects?",
  biggest_win: "What has been your biggest health improvement or win this month?",
  concerns: "Is there anything you are concerned about or would like us to focus on?",
  support_request: "Would you like additional practitioner support?",
} as const;

export const MONTHLY_CHECK_IN_SCORE_SCALES = {
  overall_wellbeing: { min: 0, max: 10, low: "very poor", high: "excellent", higherIsBetter: true },
  energy: { min: 0, max: 10, low: "very low", high: "excellent", higherIsBetter: true },
  sleep_quality: { min: 0, max: 10, low: "very poor", high: "excellent", higherIsBetter: true },
  stress: { min: 0, max: 10, low: "no stress", high: "extreme stress", higherIsBetter: false },
} as const;

export type MonthlyCheckInResponses = {
  overall_wellbeing: number;
  energy: number;
  sleep_quality: number;
  stress: number;
  symptom_change: (typeof MONTHLY_SYMPTOM_CHANGE_OPTIONS)[number];
  changed_areas: string[];
  symptom_details?: string;
  adherence: (typeof MONTHLY_ADHERENCE_OPTIONS)[number];
  medication_changes: "yes" | "no";
  medication_change_details?: string;
  unwanted_effects: "yes" | "no";
  unwanted_effect_details?: string;
  biggest_win: string;
  concerns: string;
  support_request: (typeof MONTHLY_SUPPORT_OPTIONS)[number];
};

export function getMonthlyCheckInFlags(responses: Partial<MonthlyCheckInResponses>): string[] {
  const flags: string[] = [];
  if (responses.symptom_change === "Significantly worsened" || responses.symptom_change === "Somewhat worsened") {
    flags.push(`Symptoms reported as ${responses.symptom_change.toLowerCase()}.`);
  }
  if (typeof responses.symptom_details === "string" && responses.symptom_details.trim()) {
    flags.push("New, worsening or significant symptom details provided.");
  }
  if (responses.medication_changes === "yes") flags.push("Medication or supplement changes reported.");
  if (responses.unwanted_effects === "yes") flags.push("Unwanted effects reported.");
  if (responses.support_request === "Yes, I have a question") flags.push("Practitioner question reported.");
  if (responses.support_request === "Yes, I would like to book a review") flags.push("Practitioner review requested.");
  return flags;
}

export function validateMonthlyCheckIn(responses: Partial<MonthlyCheckInResponses>): string[] {
  const errors: string[] = [];
  for (const key of ["overall_wellbeing", "energy", "sleep_quality", "stress"] as const) {
    const value = responses[key];
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 10) {
      errors.push(`${key}: enter a score from 0 to 10.`);
    }
  }
  const choices = {
    symptom_change: MONTHLY_SYMPTOM_CHANGE_OPTIONS,
    adherence: MONTHLY_ADHERENCE_OPTIONS,
    support_request: MONTHLY_SUPPORT_OPTIONS,
    medication_changes: ["yes", "no"],
    unwanted_effects: ["yes", "no"],
  } as const;
  for (const key of Object.keys(choices) as (keyof typeof choices)[]) {
    const value = responses[key];
    if (typeof value !== "string" || !(choices[key] as readonly string[]).includes(value)) {
      errors.push(`${key}: select an available answer.`);
    }
  }
  const areas = responses.changed_areas;
  if (!Array.isArray(areas) || areas.length === 0 || areas.some(area =>
    !(MONTHLY_SYMPTOM_AREAS as readonly unknown[]).includes(area))) {
    errors.push("changed_areas: select at least one available answer.");
  } else {
    if (new Set(areas).size !== areas.length) errors.push("changed_areas: remove duplicate answers.");
    if (areas.includes("No notable changes") && areas.length > 1) {
      errors.push("changed_areas: No notable changes cannot be combined with other answers.");
    }
  }
  for (const key of ["biggest_win", "concerns"] as const) {
    if (typeof responses[key] !== "string" || !responses[key].trim()) {
      errors.push(`${key}: enter an answer (write None if there is nothing to report).`);
    }
  }
  for (const key of ["symptom_details", "medication_change_details", "unwanted_effect_details"] as const) {
    if (responses[key] !== undefined && typeof responses[key] !== "string") {
      errors.push(`${key}: enter text or leave blank.`);
    }
  }
  if (responses.medication_changes === "yes" && !responses.medication_change_details?.trim()) {
    errors.push("medication_change_details: describe the medication or supplement change.");
  }
  if (responses.unwanted_effects === "yes" && !responses.unwanted_effect_details?.trim()) {
    errors.push("unwanted_effect_details: describe the unwanted effects.");
  }
  return errors;
}
