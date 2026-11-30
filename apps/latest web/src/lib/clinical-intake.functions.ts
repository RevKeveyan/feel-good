import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import {
  INTAKE_FORM_VERSION,
  getIntakeSafetyFlags,
  validateCompleteIntake,
  validateIntakeResponseShapes,
  type IntakeResponses,
} from "@/lib/clinical-intake";

const intakeInputSchema = z.object({
  currentStep: z.number().int().min(1).max(8),
  responses: z.record(z.string(), z.unknown()),
});

type AuthContext = { supabase: SupabaseClient<Database>; userId: string };
type StoredResponses = Database["public"]["Tables"]["clinic_intakes"]["Insert"]["responses"];

async function assertClinicAccess({ supabase }: AuthContext) {
  const { data, error } = await supabase.rpc("has_area_access", { _area: "clinic" });
  if (error) throw new Error("Unable to verify Clinic access.");
  if (!data) throw new Error("Forbidden: Clinic approval required");
}

async function saveDraft(context: AuthContext, currentStep: number, responses: IntakeResponses) {
  await assertClinicAccess(context);
  const shapeErrors = validateIntakeResponseShapes(responses);
  if (shapeErrors.length > 0) throw new Error(shapeErrors[0]);
  const { data: existing, error: lookupError } = await context.supabase
    .from("clinic_intakes")
    .select("id, status")
    .eq("user_id", context.userId)
    .maybeSingle();
  if (lookupError) throw new Error("Unable to load your intake form.");
  if (existing?.status === "submitted") throw new Error("Your intake form has already been submitted.");

  if (existing) {
    const { data, error } = await context.supabase
      .from("clinic_intakes")
      .update({ current_step: currentStep, responses: responses as StoredResponses })
      .eq("id", existing.id)
      .eq("status", "draft")
      .select("id, form_version, status, current_step, responses, submitted_at, created_at, updated_at")
      .single();
    if (error) throw new Error("Unable to save your intake draft.");
    return data;
  }

  const { data, error } = await context.supabase
    .from("clinic_intakes")
    .insert({ user_id: context.userId, current_step: currentStep, responses: responses as StoredResponses, status: "draft", form_version: INTAKE_FORM_VERSION })
    .select("id, form_version, status, current_step, responses, submitted_at, created_at, updated_at")
    .single();
  if (error) throw new Error("Unable to start your intake draft.");
  return data;
}

export const getMyClinicIntake = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertClinicAccess(context);
    const [{ data: profile, error: profileError }, { data: intake, error: intakeError }] = await Promise.all([
      context.supabase.from("profiles").select("display_name").eq("id", context.userId).single(),
      context.supabase.from("clinic_intakes").select("id, form_version, status, current_step, responses, submitted_at, created_at, updated_at").eq("user_id", context.userId).maybeSingle(),
    ]);
    if (profileError || intakeError) throw new Error("Unable to load your intake form.");
    return { displayName: profile.display_name ?? "Client", intake };
  });

export const saveClinicIntakeDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => intakeInputSchema.parse(input))
  .handler(async ({ data, context }) => {
    if (Object.keys(data.responses).length > 250 || JSON.stringify(data.responses).length > 500_000) throw new Error("Your intake form is too large to save.");
    return saveDraft(context, data.currentStep, data.responses);
  });

export const submitClinicIntake = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => intakeInputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const errors = validateCompleteIntake(data.responses);
    if (errors.length > 0) throw new Error(errors[0]);
    const draft = await saveDraft(context, 8, data.responses);
    const { data: submitted, error } = await context.supabase
      .from("clinic_intakes")
      .update({ status: "submitted", submitted_at: new Date().toISOString(), current_step: 8, responses: data.responses as StoredResponses })
      .eq("id", draft.id)
      .eq("status", "draft")
      .select("id, form_version, status, current_step, responses, submitted_at, created_at, updated_at")
      .single();
    if (error) throw new Error("Unable to submit your intake form.");
    const { error: auditError } = await context.supabase.from("clinical_audit_events").insert({
      client_id: context.userId,
      actor_id: context.userId,
      record_type: "intake",
      record_id: submitted.id,
      action: "intake_submitted",
      details: { flags: getIntakeSafetyFlags(data.responses), form_version: INTAKE_FORM_VERSION },
    });
    if (auditError) throw new Error("Your intake was submitted, but its review event could not be recorded. Please contact support.");
    return submitted;
  });
