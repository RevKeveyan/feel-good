import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { canReviewClinicalRecord } from "@/lib/clinical-review";

type AuthContext = { supabase: SupabaseClient<Database>; userId: string };

async function hasRole(context: AuthContext, role: "admin" | "practitioner") {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: role });
  if (error) throw new Error("Unable to verify clinical permissions.");
  return Boolean(data);
}

async function assertReviewer(context: AuthContext) {
  const [admin, practitioner] = await Promise.all([hasRole(context, "admin"), hasRole(context, "practitioner")]);
  if (!admin && !practitioner) throw new Error("Forbidden: practitioner access required");
  return { admin, practitioner };
}

export const getClinicalReviewQueue = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const permissions = await assertReviewer(context);
    const [intakesResult, checkInsResult, reviewsResult, profilesResult, assignmentsResult] = await Promise.all([
      context.supabase.from("clinic_intakes").select("id, user_id, form_version, status, current_step, responses, submitted_at, created_at, updated_at").order("updated_at", { ascending: false }).limit(100),
      context.supabase.from("clinic_monthly_check_ins").select("id, user_id, reporting_month, form_version, status, responses, submitted_at, created_at, updated_at").order("updated_at", { ascending: false }).limit(100),
      context.supabase.from("clinical_reviews").select("id, client_id, record_type, record_id, reviewer_id, summary, safety_flags, created_at").order("created_at", { ascending: false }).limit(200),
      context.supabase.from("profiles").select("id, display_name"),
      context.supabase.from("practitioner_clients").select("practitioner_id, client_id, assigned_at"),
    ]);
    const failure = intakesResult.error ?? checkInsResult.error ?? reviewsResult.error ?? profilesResult.error ?? assignmentsResult.error;
    if (failure) throw new Error("Unable to load the clinical review queue.");
    return {
      permissions,
      intakes: (intakesResult.data ?? []).filter((record) => canReviewClinicalRecord(context.userId, record.user_id)),
      checkIns: (checkInsResult.data ?? []).filter((record) => canReviewClinicalRecord(context.userId, record.user_id)),
      reviews: (reviewsResult.data ?? []).filter((record) => canReviewClinicalRecord(context.userId, record.client_id)),
      profiles: profilesResult.data ?? [],
      assignments: assignmentsResult.data ?? [],
    };
  });

export const submitClinicalReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    recordType: z.enum(["intake", "monthly_check_in"]),
    recordId: z.string().uuid(),
    summary: z.string().trim().min(1).max(10000),
    safetyFlags: z.array(z.string().trim().min(1).max(300)).max(30),
  }).parse(input))
  .handler(async ({ data, context }) => {
    await assertReviewer(context);
    const table = data.recordType === "intake" ? "clinic_intakes" : "clinic_monthly_check_ins";
    const { data: record, error: recordError } = await context.supabase.from(table).select("id, user_id").eq("id", data.recordId).single();
    if (recordError || !record) throw new Error("The clinical record is unavailable or you are not assigned to this client.");
    if (!canReviewClinicalRecord(context.userId, record.user_id)) throw new Error("You cannot review your own clinical submission.");
    const { data: review, error } = await context.supabase.from("clinical_reviews").insert({
      client_id: record.user_id,
      record_type: data.recordType,
      record_id: data.recordId,
      reviewer_id: context.userId,
      summary: data.summary,
      safety_flags: data.safetyFlags,
    }).select("id, created_at").single();
    if (error) throw new Error("Unable to save your clinical review.");
    const { error: auditError } = await context.supabase.from("clinical_audit_events").insert({
      client_id: record.user_id,
      actor_id: context.userId,
      record_type: "review",
      record_id: review.id,
      action: "clinical_review_submitted",
      details: { reviewed_record_type: data.recordType, reviewed_record_id: data.recordId },
    });
    if (auditError) throw new Error("Your review was saved, but its audit event could not be recorded.");
    return review;
  });

export const assignPractitionerClient = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ practitionerId: z.string().uuid(), clientId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const admin = await hasRole(context, "admin");
    if (!admin) throw new Error("Forbidden: administrator access required");
    if (data.practitionerId === data.clientId) throw new Error("A practitioner cannot be assigned as their own client.");
    const { data: isPractitioner, error: roleError } = await context.supabase.rpc("has_role", { _user_id: data.practitionerId, _role: "practitioner" });
    if (roleError || !isPractitioner) throw new Error("The selected account does not have the practitioner role.");
    const { error } = await context.supabase.from("practitioner_clients").upsert({
      practitioner_id: data.practitionerId,
      client_id: data.clientId,
      assigned_by: context.userId,
    });
    if (error) throw new Error("Unable to assign this client.");
    return { ok: true };
  });
