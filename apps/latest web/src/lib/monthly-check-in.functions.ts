import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { assertCheckInAvailable, clinicFormStatusSchema } from "@/lib/clinic-availability";
import {
  MONTHLY_ADHERENCE_OPTIONS,
  MONTHLY_SUPPORT_OPTIONS,
  MONTHLY_SYMPTOM_AREAS,
  MONTHLY_SYMPTOM_CHANGE_OPTIONS,
  getMonthlyCheckInFlags,
  validateMonthlyCheckIn,
  type MonthlyCheckInResponses,
} from "@/lib/monthly-check-in";

const monthlyResponseSchema = z.object({
  overall_wellbeing: z.number().finite().min(0).max(10),
  energy: z.number().finite().min(0).max(10),
  sleep_quality: z.number().finite().min(0).max(10),
  stress: z.number().finite().min(0).max(10),
  symptom_change: z.enum(MONTHLY_SYMPTOM_CHANGE_OPTIONS),
  changed_areas: z.array(z.enum(MONTHLY_SYMPTOM_AREAS)).max(20),
  symptom_details: z.string().max(5000).optional(),
  adherence: z.enum(MONTHLY_ADHERENCE_OPTIONS),
  medication_changes: z.enum(["yes", "no"]),
  medication_change_details: z.string().max(5000).optional(),
  unwanted_effects: z.enum(["yes", "no"]),
  unwanted_effect_details: z.string().max(5000).optional(),
  biggest_win: z.string().max(5000),
  concerns: z.string().max(5000),
  support_request: z.enum(MONTHLY_SUPPORT_OPTIONS),
}).strict();

const monthlyInputSchema = z.object({
  reportingMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  responses: monthlyResponseSchema.partial(),
});

type AuthContext = { supabase: SupabaseClient<Database>; userId: string };

async function assertClinicAccess({ supabase }: AuthContext) {
  const { data, error } = await supabase.rpc("has_area_access", { _area: "clinic" });
  if (error) throw new Error("Unable to verify Clinic access.");
  if (!data) throw new Error("Forbidden: Clinic approval required");
}

function monthStart(value: string) {
  return `${value}-01`;
}

async function saveDraft(context: AuthContext, reportingMonth: string, responses: Partial<MonthlyCheckInResponses>) {
  await assertClinicAccess(context);
  const { data: availability, error: availabilityError } = await context.supabase.rpc("get_my_clinic_form_status");
  if (availabilityError) throw new Error("Unable to check your next check-in date.");
  assertCheckInAvailable(clinicFormStatusSchema.parse(availability));
  const month = monthStart(reportingMonth);
  const { data: existing, error: lookupError } = await context.supabase
    .from("clinic_monthly_check_ins")
    .select("id, status")
    .eq("user_id", context.userId)
    .eq("reporting_month", month)
    .maybeSingle();
  if (lookupError) throw new Error("Unable to load this check-in.");
  if (existing?.status === "submitted") throw new Error("This monthly check-in has already been submitted.");

  if (existing) {
    const { data, error } = await context.supabase
      .from("clinic_monthly_check_ins")
      .update({ responses })
      .eq("id", existing.id)
      .eq("status", "draft")
      .select("id, reporting_month, status, responses, submitted_at, updated_at")
      .single();
    if (error) throw new Error("Unable to save your check-in draft.");
    return data;
  }

  const { data, error } = await context.supabase
    .from("clinic_monthly_check_ins")
    .insert({ user_id: context.userId, reporting_month: month, responses, status: "draft" })
    .select("id, reporting_month, status, responses, submitted_at, updated_at")
    .single();
  if (error) throw new Error("Unable to start your check-in draft.");
  return data;
}

export const getMyMonthlyCheckIns = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertClinicAccess(context);
    const [{ data: profile, error: profileError }, { data: records, error: recordsError }] = await Promise.all([
      context.supabase.from("profiles").select("display_name").eq("id", context.userId).single(),
      context.supabase
        .from("clinic_monthly_check_ins")
        .select("id, reporting_month, form_version, status, responses, submitted_at, created_at, updated_at")
        .eq("user_id", context.userId)
        .order("reporting_month", { ascending: false }),
    ]);
    if (profileError || recordsError) throw new Error("Unable to load your check-in history.");
    const { data: availability, error: availabilityError } = await context.supabase.rpc("get_my_clinic_form_status");
    if (availabilityError) throw new Error("Unable to check your next check-in date.");
    return { displayName: profile.display_name ?? "Client", records: records ?? [], availability: clinicFormStatusSchema.parse(availability) };
  });

export const saveMonthlyCheckInDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => monthlyInputSchema.parse(input))
  .handler(async ({ data, context }) => {
    if (JSON.stringify(data.responses).length > 100_000) throw new Error("Your check-in is too large to save.");
    return saveDraft(context, data.reportingMonth, data.responses);
  });

export const submitMonthlyCheckIn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => monthlyInputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const errors = validateMonthlyCheckIn(data.responses);
    if (errors.length > 0) throw new Error(errors[0]);
    const responses = data.responses as MonthlyCheckInResponses;
    const draft = await saveDraft(context, data.reportingMonth, responses);
    const submittedAt = new Date().toISOString();
    const { data: submitted, error } = await context.supabase
      .from("clinic_monthly_check_ins")
      .update({ status: "submitted", submitted_at: submittedAt, responses })
      .eq("id", draft.id)
      .eq("status", "draft")
      .select("id, reporting_month, status, responses, submitted_at, updated_at")
      .single();
    if (error) throw new Error("Unable to submit your monthly check-in.");

    const { error: auditError } = await context.supabase.from("clinical_audit_events").insert({
      client_id: context.userId,
      actor_id: context.userId,
      record_type: "monthly_check_in",
      record_id: submitted.id,
      action: "check_in_submitted",
      details: { flags: getMonthlyCheckInFlags(responses), form_version: "2026-11-27" },
    });
    if (auditError) throw new Error("Your check-in was submitted, but its review event could not be recorded. Please contact support.");
    return submitted;
  });
