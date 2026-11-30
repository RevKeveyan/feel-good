import type { ComponentProps } from "react";
import type { ClinicIntakeFormView } from "@/components/ClinicIntakeForm";
import type { MonthlyCheckInFormView } from "@/components/MonthlyCheckInForm";
import type { ClinicalReviewQueueView } from "@/components/ClinicalReviewQueue";
import { ALL_INTAKE_FIELDS, type IntakeResponses } from "@/lib/clinical-intake";
import type { MonthlyCheckInResponses } from "@/lib/monthly-check-in";

export type PreviewIntakeData = ComponentProps<typeof ClinicIntakeFormView>["data"];
export type PreviewMonthlyData = ComponentProps<typeof MonthlyCheckInFormView>["data"];
export type PreviewReviewData = ComponentProps<typeof ClinicalReviewQueueView>["data"];

export const PREVIEW_CLIENT_ID = "preview-client";
export const PREVIEW_DATE = "2026-11-27T10:00:00Z";
export const PREVIEW_MONTHLY_RESPONSES: MonthlyCheckInResponses = {
  overall_wellbeing: 7, energy: 7, sleep_quality: 6, stress: 4,
  symptom_change: "Somewhat improved", changed_areas: ["No notable changes"],
  adherence: "Most days", medication_changes: "no", unwanted_effects: "no",
  biggest_win: "I have been more consistent with my evening routine.",
  concerns: "I would like to discuss my sleep routine.",
  support_request: "Yes, I have a question",
};

export function createPreviewIntakeResponses(): IntakeResponses {
  const responses: IntakeResponses = {};
  for (const field of ALL_INTAKE_FIELDS) {
    if (field.type === "single_choice" || field.type === "bristol") responses[field.id] = field.options?.[0] ?? "";
    else if (field.type === "multi_choice") responses[field.id] = field.options?.slice(0, 1) ?? [];
    else if (field.type === "number" || field.type === "scale") responses[field.id] = field.min ?? 5;
    else if (field.type === "medication_list") responses[field.id] = [];
    else if (field.type === "date") responses[field.id] = "2026-11-27";
    else if (field.type === "email") responses[field.id] = "hello@thefeelgoodsociety.com.au";
    else if (field.type === "time") responses[field.id] = "22:00";
    else if (field.type === "phone") responses[field.id] = "0400000000";
    else responses[field.id] = "Preview response";
  }
  return { ...responses, first_name: "Suzzi", last_name: "Hartery", preferred_name: "Suzzi", full_name: "Suzzi Hartery", signature: "Suzzi Hartery" };
}

export function previewIntake(responses: IntakeResponses = {}, status = "draft", currentStep = 1): NonNullable<PreviewIntakeData["intake"]> {
  return { id: "preview-intake", form_version: "2026-11-27", status, current_step: currentStep,
    responses: responses as NonNullable<PreviewIntakeData["intake"]>["responses"],
    submitted_at: status === "submitted" ? PREVIEW_DATE : null, created_at: PREVIEW_DATE, updated_at: PREVIEW_DATE };
}

export function previewMonthlyRecord(month: string, responses: Partial<MonthlyCheckInResponses>, status = "submitted"): PreviewMonthlyData["records"][number] {
  return { id: `preview-monthly-${month}`, reporting_month: `${month}-01`, responses, status,
    form_version: "2026-11-27", submitted_at: status === "submitted" ? PREVIEW_DATE : null,
    created_at: PREVIEW_DATE, updated_at: PREVIEW_DATE };
}

export function createPreviewReviewData(): PreviewReviewData {
  return {
    permissions: { admin: true, practitioner: true },
    profiles: [{ id: PREVIEW_CLIENT_ID, display_name: "Suzzi Hartery" }],
    assignments: [], reviews: [],
    intakes: [{ ...previewIntake(createPreviewIntakeResponses(), "submitted", 8), user_id: PREVIEW_CLIENT_ID }],
    checkIns: [{ ...previewMonthlyRecord("2026-11", PREVIEW_MONTHLY_RESPONSES), user_id: PREVIEW_CLIENT_ID }],
  };
}