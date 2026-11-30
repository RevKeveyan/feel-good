import { INTAKE_STEPS, type IntakeField } from "@/lib/clinic/clinical-intake-definition";

export type MedicationEntry = Record<string, string>;
export type IntakeResponses = Record<string, unknown>;
export const INTAKE_FORM_VERSION = "2026-11-27";

export const ALL_INTAKE_FIELDS = INTAKE_STEPS.flatMap((step) => step.sections.flatMap((section) => section.fields));
export const INTAKE_FIELD_LOOKUP = new Map(ALL_INTAKE_FIELDS.map((field) => [field.id, field]));

function withVisibilityFlags(responses: IntakeResponses): IntakeResponses {
  const focus = Array.isArray(responses.health_focus) ? responses.health_focus.filter((item): item is string => typeof item === "string") : [];
  const sex = responses.sex_assigned_at_birth;
  return {
    ...responses,
    show_menstrual_health: sex === "Female" || sex === "Intersex" || focus.some((item) => ["Menstrual health", "Hormone health", "Fertility & preconception", "Pregnancy & postpartum"].includes(item)),
    show_perimenopause_menopause: focus.includes("Perimenopause & menopause"),
  };
}

function conditionMatches(field: IntakeField, responses: IntakeResponses): boolean {
  if (!field.condition) return true;
  const value = responses[field.condition.field];
  if (field.condition.equals) {
    return Array.isArray(value) ? field.condition.equals.some((expected) => value.includes(expected)) : field.condition.equals.includes(value as string | boolean);
  }
  if (field.condition.includes) {
    return Array.isArray(value) && value.some((item) => typeof item === "string" && field.condition!.includes!.includes(item));
  }
  return true;
}

export function isIntakeFieldVisible(field: IntakeField, rawResponses: IntakeResponses, ancestors = new Set<string>()): boolean {
  if (ancestors.has(field.id)) return false;
  const responses = withVisibilityFlags(rawResponses);
  if (!conditionMatches(field, responses)) return false;
  const parentId = field.condition?.field;
  if (!parentId) return true;
  const parent = INTAKE_FIELD_LOOKUP.get(parentId);
  if (!parent) return true;
  const nextAncestors = new Set(ancestors);
  nextAncestors.add(field.id);
  return isIntakeFieldVisible(parent, rawResponses, nextAncestors);
}

export function visibleIntakeFields(stepIndex: number, responses: IntakeResponses): IntakeField[] {
  const step = INTAKE_STEPS[stepIndex];
  if (!step) return [];
  return step.sections.flatMap((section) => section.fields).filter((field) => isIntakeFieldVisible(field, responses));
}

function isEmpty(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === "string" && !value.trim()) || (Array.isArray(value) && value.length === 0);
}

export function validateIntakeResponseShapes(responses: IntakeResponses): string[] {
  const errors: string[] = [];
  for (const [id, value] of Object.entries(responses)) {
    if (id.startsWith("show_")) continue;
    const field = INTAKE_FIELD_LOOKUP.get(id);
    if (!field) {
      errors.push(`${id}: unknown field.`);
      continue;
    }
    if (isEmpty(value)) continue;
    if (["short_text", "long_text", "email", "phone", "date", "time"].includes(field.type)) {
      if (typeof value !== "string" || value.length > 10000) errors.push(`${id}: enter a valid text answer.`);
    } else if (field.type === "number" || field.type === "scale") {
      if (typeof value !== "number" || !Number.isFinite(value)) errors.push(`${id}: enter a valid number.`);
      else if ((field.min !== undefined && value < field.min) || (field.max !== undefined && value > field.max)) errors.push(`${id}: enter a number from ${field.min} to ${field.max}.`);
    } else if (field.type === "single_choice" || field.type === "bristol") {
      if (typeof value !== "string" || !field.options?.includes(value)) errors.push(`${id}: select an available answer.`);
    } else if (field.type === "multi_choice") {
      if (!Array.isArray(value) || value.length > 100 || value.some((item) => typeof item !== "string" || !field.options?.includes(item))) errors.push(`${id}: select available answers.`);
    } else if (field.type === "medication_list") {
      if (!Array.isArray(value) || value.length > 50 || value.some((row) => !row || typeof row !== "object" || Array.isArray(row) || Object.values(row).some((cell) => typeof cell !== "string" || cell.length > 1000))) {
        errors.push(`${id}: enter valid medication rows.`);
      }
    }
  }
  if (typeof responses.email_address === "string" && responses.email_address && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(responses.email_address)) {
    errors.push("email_address: enter a valid email address.");
  }
  return errors;
}

export function validateIntakeStep(stepIndex: number, responses: IntakeResponses, submitting = false): string[] {
  const errors = validateIntakeResponseShapes(responses);
  for (const field of visibleIntakeFields(stepIndex, responses)) {
    if (field.required && isEmpty(responses[field.id])) errors.push(`${field.label.replace(/\*$/, "")}: required.`);
  }
  if (submitting && stepIndex === 7) {
    for (const id of ["information_accuracy", "privacy_acknowledgement", "informed_consent", "full_name", "signature", "date"]) {
      const field = INTAKE_FIELD_LOOKUP.get(id)!;
      if (isEmpty(responses[id])) errors.push(`${field.label.replace(/[:_].*$/, "")}: required for consent and signature.`);
    }
  }
  return [...new Set(errors)];
}

export function validateCompleteIntake(responses: IntakeResponses): string[] {
  return [...new Set(INTAKE_STEPS.flatMap((_, index) => validateIntakeStep(index, responses, true)))];
}

export function getIntakeSafetyFlags(responses: IntakeResponses): string[] {
  const flags: string[] = [];
  if (responses.allergies === "Yes") flags.push("Allergies or previous reactions reported.");
  if (responses.prescription_medicines === "Yes") flags.push("Prescription medicines reported.");
  if (responses.peptides === "Yes") flags.push("Peptides or injectable therapies reported.");
  if (responses.pregnant === "Yes" || responses.pregnant === "Unsure") flags.push(`Pregnancy answer: ${String(responses.pregnant)}.`);
  if (responses.breastfeeding === "Yes") flags.push("Breastfeeding reported.");
  if (responses.cancer_history === "Yes") flags.push("Cancer history reported.");
  if (responses.head_injury_history === "Yes") flags.push("Significant head injury or concussion reported.");
  const symptoms = new Set(ALL_INTAKE_FIELDS.filter((field) => field.id.startsWith("symptoms_")).flatMap((field) => Array.isArray(responses[field.id]) ? responses[field.id] as string[] : []));
  for (const symptom of ["Chest discomfort", "Blood in stool", "Fainting", "Breathing difficulties"]) {
    if (symptoms.has(symptom)) flags.push(`${symptom} reported in current symptoms.`);
  }
  return flags;
}

export function buildIntakeSummary(responses: IntakeResponses): string[] {
  const summary: string[] = [];
  const name = [responses.preferred_name, responses.first_name, responses.last_name].find((value) => typeof value === "string" && value.trim());
  if (name) summary.push(`Client: ${String(name)}`);
  if (typeof responses.current_support === "string" && responses.current_support) summary.push(`Main support request: ${responses.current_support}`);
  if (Array.isArray(responses.health_focus) && responses.health_focus.length) summary.push(`Health focus: ${responses.health_focus.join(", ")}`);
  if (responses.diagnosed_conditions === "Yes") summary.push("Current or previous diagnosed conditions reported.");
  if (responses.prescription_medicines === "Yes") summary.push("Prescription medicine details included.");
  if (responses.supplements === "Yes") summary.push("Supplement or herbal medicine details included.");
  if (typeof responses.six_month_improvements === "string" && responses.six_month_improvements) summary.push(`Six-month goal: ${responses.six_month_improvements}`);
  return summary;
}
