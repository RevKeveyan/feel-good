/**
 * Mobile port of the web app's server functions (`src/lib/*.functions.ts`).
 * The web runs these on its server with the signed-in user's Supabase client, so every
 * read and write is already enforced by row-level security. Mobile calls the same
 * queries directly with the signed-in client and keeps the same checks and messages.
 */
import { z } from "zod";
import { supabase } from "@/lib/supabase";
import type { AccessStatus, AppArea } from "@/lib/clinic/area-access";
import { clinicFormStatusSchema, assertCheckInAvailable, type ClinicFormStatus } from "@/lib/clinic/clinic-availability";
import {
  INTAKE_FORM_VERSION,
  getIntakeSafetyFlags,
  validateCompleteIntake,
  validateIntakeResponseShapes,
  type IntakeResponses,
} from "@/lib/clinic/clinical-intake";
import {
  getMonthlyCheckInFlags,
  validateMonthlyCheckIn,
  type MonthlyCheckInResponses,
} from "@/lib/clinic/monthly-check-in";
import { canReviewClinicalRecord } from "@/lib/clinic/clinical-review";
import { canAddCustomHabit, customHabitTitle } from "@/lib/clinic/clinic-custom-habits";
import { DEFAULT_REMINDER, reminderSchema, type ReminderPreference } from "@/lib/clinic/settings";
import { importedResultSchema, type ImportedResult } from "@/lib/clinic/result-import";
import type { MonitoredClient } from "@/lib/clinic/hub-monitoring";
import { localDate, type CareHubData, type CareResult, type CareSupplement } from "@/lib/clinic/care-hub";

async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Unauthorized: sign in again.");
  return data.user.id;
}

async function hasRole(userId: string, role: "admin" | "practitioner"): Promise<boolean> {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: role });
  if (error) throw new Error(error.message);
  return data === true;
}

async function assertAdmin(userId: string) {
  if (!(await hasRole(userId, "admin"))) throw new Error("Forbidden: admin role required");
}

/* ---------------------------------------------------------------- area access */

export type AppAccess = {
  access: Array<{ area: string; status: string }>;
  isAdmin: boolean;
  isPractitioner: boolean;
};

export async function getAppAccess(): Promise<AppAccess> {
  const userId = await requireUserId();
  const [access, adminRole, practitionerRole] = await Promise.all([
    supabase.from("app_area_access").select("area, status").eq("user_id", userId),
    supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
    supabase.rpc("has_role", { _user_id: userId, _role: "practitioner" }),
  ]);
  if (adminRole.error) throw new Error(adminRole.error.message);
  const isAdmin = adminRole.data === true;
  if (access.error && !isAdmin) throw new Error(access.error.message);
  // An older backend may not recognise the practitioner role yet.
  return {
    access: access.data ?? [],
    isAdmin,
    isPractitioner: !practitionerRole.error && practitionerRole.data === true,
  };
}

export function accessMap(data: AppAccess): Partial<Record<AppArea, AccessStatus>> {
  if (data.isAdmin) return { challenge: "approved", clinic: "approved" };
  const access: Partial<Record<AppArea, AccessStatus>> = {};
  for (const row of data.access) {
    if ((row.area === "challenge" || row.area === "clinic") && (row.status === "approved" || row.status === "pending" || row.status === "declined")) access[row.area] = row.status;
  }
  return access;
}

export async function checkAreaAccess(area: AppArea): Promise<boolean> {
  const { data, error } = await supabase.rpc("has_area_access", { _area: area });
  if (error) throw new Error(error.message);
  return data === true;
}

export async function requestAreaAccess(area: AppArea) {
  const { error } = await supabase.rpc("request_area_access", { _area: area });
  if (error) throw new Error(error.message);
  return { ok: true };
}

export type MemberAccess = {
  profiles: Array<{ id: string; display_name: string | null; email: string | null }>;
  access: Array<{ user_id: string; area: string; status: string; requested_at: string }>;
};

export async function listMemberAccess(): Promise<MemberAccess> {
  const userId = await requireUserId();
  await assertAdmin(userId);
  const [members, access] = await Promise.all([
    supabase.rpc("list_registration_members").neq("id", userId),
    supabase.from("app_area_access").select("user_id, area, status, requested_at"),
  ]);
  if (access.error) throw new Error(access.error.message);
  if (members.error?.code === "PGRST202") {
    const { data, error } = await supabase.from("profiles").select("id, display_name")
      .neq("id", userId).order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { profiles: (data ?? []).map((profile) => ({ ...profile, email: null })), access: access.data ?? [] };
  }
  if (members.error) throw new Error(members.error.message);
  return { profiles: members.data ?? [], access: access.data ?? [] };
}

export async function reviewMemberAccess(input: { userId: string; area: AppArea; status: AccessStatus }) {
  const userId = await requireUserId();
  await assertAdmin(userId);
  const { error } = await supabase.from("app_area_access").upsert({
    user_id: input.userId, area: input.area, status: input.status,
    reviewed_by: userId, reviewed_at: new Date().toISOString(),
  }, { onConflict: "user_id,area" });
  if (error) throw new Error(error.message);
  return { ok: true };
}

/* ---------------------------------------------------------------- clinic status */

export class ClinicFormsUnavailableError extends Error {}

export async function getMyClinicFormStatus(): Promise<ClinicFormStatus> {
  const { data, error } = await supabase.rpc("get_my_clinic_form_status");
  if (error?.code === "PGRST202") throw new ClinicFormsUnavailableError("Clinic forms are not available on this backend yet.");
  if (error) throw new Error("Unable to load your Clinic form dates.");
  return clinicFormStatusSchema.parse(data);
}

async function assertClinicAccess() {
  const { data, error } = await supabase.rpc("has_area_access", { _area: "clinic" });
  if (error) throw new Error("Unable to verify Clinic access.");
  if (!data) throw new Error("Forbidden: Clinic approval required");
}

/* ---------------------------------------------------------------- intake */

const INTAKE_COLUMNS = "id, form_version, status, current_step, responses, submitted_at, created_at, updated_at";
export type IntakeRecord = {
  id: string; form_version: string; status: "draft" | "submitted"; current_step: number;
  responses: IntakeResponses; submitted_at: string | null; created_at: string; updated_at: string;
};
export type MyClinicIntake = { displayName: string; intake: IntakeRecord | null };

async function saveIntake(currentStep: number, responses: IntakeResponses): Promise<IntakeRecord> {
  const userId = await requireUserId();
  await assertClinicAccess();
  const shapeErrors = validateIntakeResponseShapes(responses);
  if (shapeErrors.length > 0) throw new Error(shapeErrors[0]);
  const { data: existing, error: lookupError } = await supabase.from("clinic_intakes").select("id, status").eq("user_id", userId).maybeSingle();
  if (lookupError) throw new Error("Unable to load your intake form.");
  if (existing?.status === "submitted") throw new Error("Your intake form has already been submitted.");
  if (existing) {
    const { data, error } = await supabase.from("clinic_intakes").update({ current_step: currentStep, responses }).eq("id", existing.id).eq("status", "draft").select(INTAKE_COLUMNS).single();
    if (error) throw new Error("Unable to save your intake draft.");
    return data as IntakeRecord;
  }
  const { data, error } = await supabase.from("clinic_intakes").insert({ user_id: userId, current_step: currentStep, responses, status: "draft", form_version: INTAKE_FORM_VERSION }).select(INTAKE_COLUMNS).single();
  if (error) throw new Error("Unable to start your intake draft.");
  return data as IntakeRecord;
}

export async function getMyClinicIntake(): Promise<MyClinicIntake> {
  const userId = await requireUserId();
  await assertClinicAccess();
  const [{ data: profile, error: profileError }, { data: intake, error: intakeError }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", userId).single(),
    supabase.from("clinic_intakes").select(INTAKE_COLUMNS).eq("user_id", userId).maybeSingle(),
  ]);
  if (profileError || intakeError) throw new Error("Unable to load your intake form.");
  return { displayName: profile?.display_name ?? "Client", intake: (intake as IntakeRecord | null) ?? null };
}

export async function saveClinicIntakeDraft(input: { currentStep: number; responses: IntakeResponses }) {
  if (Object.keys(input.responses).length > 250 || JSON.stringify(input.responses).length > 500_000) throw new Error("Your intake form is too large to save.");
  return saveIntake(input.currentStep, input.responses);
}

export async function submitClinicIntake(input: { currentStep: number; responses: IntakeResponses }) {
  const errors = validateCompleteIntake(input.responses);
  if (errors.length > 0) throw new Error(errors[0]);
  const userId = await requireUserId();
  const draft = await saveIntake(8, input.responses);
  const { data: submitted, error } = await supabase.from("clinic_intakes")
    .update({ status: "submitted", submitted_at: new Date().toISOString(), current_step: 8, responses: input.responses })
    .eq("id", draft.id).eq("status", "draft").select(INTAKE_COLUMNS).single();
  if (error || !submitted) throw new Error("Unable to submit your intake form.");
  const { error: auditError } = await supabase.from("clinical_audit_events").insert({
    client_id: userId, actor_id: userId, record_type: "intake", record_id: submitted.id,
    action: "intake_submitted", details: { flags: getIntakeSafetyFlags(input.responses), form_version: INTAKE_FORM_VERSION },
  });
  if (auditError) throw new Error("Your intake was submitted, but its review event could not be recorded. Please contact support.");
  return submitted as IntakeRecord;
}

/* ---------------------------------------------------------------- monthly check-in */

const MONTHLY_COLUMNS = "id, reporting_month, form_version, status, responses, submitted_at, created_at, updated_at";
export type MonthlyRecord = {
  id: string; reporting_month: string; form_version?: string; status: "draft" | "submitted";
  responses: Partial<MonthlyCheckInResponses>; submitted_at: string | null; created_at?: string; updated_at: string;
};
export type MyMonthlyCheckIns = { displayName: string; records: MonthlyRecord[]; availability: ClinicFormStatus };

async function saveMonthly(reportingMonth: string, responses: Partial<MonthlyCheckInResponses>) {
  const userId = await requireUserId();
  await assertClinicAccess();
  const { data: availability, error: availabilityError } = await supabase.rpc("get_my_clinic_form_status");
  if (availabilityError) throw new Error("Unable to check your next check-in date.");
  assertCheckInAvailable(clinicFormStatusSchema.parse(availability));
  const month = `${reportingMonth}-01`;
  const { data: existing, error: lookupError } = await supabase.from("clinic_monthly_check_ins").select("id, status").eq("user_id", userId).eq("reporting_month", month).maybeSingle();
  if (lookupError) throw new Error("Unable to load this check-in.");
  if (existing?.status === "submitted") throw new Error("This monthly check-in has already been submitted.");
  if (existing) {
    const { data, error } = await supabase.from("clinic_monthly_check_ins").update({ responses }).eq("id", existing.id).eq("status", "draft").select("id, reporting_month, status, responses, submitted_at, updated_at").single();
    if (error) throw new Error("Unable to save your check-in draft.");
    return data as MonthlyRecord;
  }
  const { data, error } = await supabase.from("clinic_monthly_check_ins").insert({ user_id: userId, reporting_month: month, responses, status: "draft" }).select("id, reporting_month, status, responses, submitted_at, updated_at").single();
  if (error) throw new Error("Unable to start your check-in draft.");
  return data as MonthlyRecord;
}

export async function getMyMonthlyCheckIns(): Promise<MyMonthlyCheckIns> {
  const userId = await requireUserId();
  await assertClinicAccess();
  const [{ data: profile, error: profileError }, { data: records, error: recordsError }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", userId).single(),
    supabase.from("clinic_monthly_check_ins").select(MONTHLY_COLUMNS).eq("user_id", userId).order("reporting_month", { ascending: false }),
  ]);
  if (profileError || recordsError) throw new Error("Unable to load your check-in history.");
  const { data: availability, error: availabilityError } = await supabase.rpc("get_my_clinic_form_status");
  if (availabilityError) throw new Error("Unable to check your next check-in date.");
  return { displayName: profile?.display_name ?? "Client", records: (records ?? []) as MonthlyRecord[], availability: clinicFormStatusSchema.parse(availability) };
}

export async function saveMonthlyCheckInDraft(input: { reportingMonth: string; responses: Partial<MonthlyCheckInResponses> }) {
  if (JSON.stringify(input.responses).length > 100_000) throw new Error("Your check-in is too large to save.");
  return saveMonthly(input.reportingMonth, input.responses);
}

export async function submitMonthlyCheckIn(input: { reportingMonth: string; responses: Partial<MonthlyCheckInResponses> }) {
  const errors = validateMonthlyCheckIn(input.responses);
  if (errors.length > 0) throw new Error(errors[0]);
  const userId = await requireUserId();
  const responses = input.responses as MonthlyCheckInResponses;
  const draft = await saveMonthly(input.reportingMonth, responses);
  const { data: submitted, error } = await supabase.from("clinic_monthly_check_ins")
    .update({ status: "submitted", submitted_at: new Date().toISOString(), responses })
    .eq("id", draft.id).eq("status", "draft").select("id, reporting_month, status, responses, submitted_at, updated_at").single();
  if (error || !submitted) throw new Error("Unable to submit your monthly check-in.");
  const { error: auditError } = await supabase.from("clinical_audit_events").insert({
    client_id: userId, actor_id: userId, record_type: "monthly_check_in", record_id: submitted.id,
    action: "check_in_submitted", details: { flags: getMonthlyCheckInFlags(responses), form_version: "2026-11-27" },
  });
  if (auditError) throw new Error("Your check-in was submitted, but its review event could not be recorded. Please contact support.");
  return submitted as MonthlyRecord;
}

/* ---------------------------------------------------------------- clinical review */

export type ReviewQueue = {
  permissions: { admin: boolean; practitioner: boolean };
  intakes: Array<{ id: string; user_id: string; status: string; responses: Record<string, unknown>; submitted_at: string | null }>;
  checkIns: Array<{ id: string; user_id: string; reporting_month: string; status: string; responses: Record<string, unknown>; submitted_at: string | null }>;
  reviews: Array<{ id: string; client_id: string; record_type: string; record_id: string; reviewer_id: string; summary: string; created_at: string }>;
  profiles: Array<{ id: string; display_name: string | null }>;
  assignments: Array<{ practitioner_id: string; client_id: string; assigned_at: string }>;
};

async function assertReviewer(userId: string) {
  const [admin, practitioner] = await Promise.all([hasRole(userId, "admin"), hasRole(userId, "practitioner")]);
  if (!admin && !practitioner) throw new Error("Forbidden: practitioner access required");
  return { admin, practitioner };
}

export async function getClinicalReviewQueue(): Promise<ReviewQueue> {
  const userId = await requireUserId();
  const permissions = await assertReviewer(userId);
  const [intakes, checkIns, reviews, profiles, assignments] = await Promise.all([
    supabase.from("clinic_intakes").select("id, user_id, form_version, status, current_step, responses, submitted_at, created_at, updated_at").order("updated_at", { ascending: false }).limit(100),
    supabase.from("clinic_monthly_check_ins").select("id, user_id, reporting_month, form_version, status, responses, submitted_at, created_at, updated_at").order("updated_at", { ascending: false }).limit(100),
    supabase.from("clinical_reviews").select("id, client_id, record_type, record_id, reviewer_id, summary, safety_flags, created_at").order("created_at", { ascending: false }).limit(200),
    supabase.from("profiles").select("id, display_name"),
    supabase.from("practitioner_clients").select("practitioner_id, client_id, assigned_at"),
  ]);
  const failure = intakes.error ?? checkIns.error ?? reviews.error ?? profiles.error ?? assignments.error;
  if (failure) throw new Error("Unable to load the clinical review queue.");
  return {
    permissions,
    intakes: (intakes.data ?? []).filter((r: { user_id: string }) => canReviewClinicalRecord(userId, r.user_id)),
    checkIns: (checkIns.data ?? []).filter((r: { user_id: string }) => canReviewClinicalRecord(userId, r.user_id)),
    reviews: (reviews.data ?? []).filter((r: { client_id: string }) => canReviewClinicalRecord(userId, r.client_id)),
    profiles: profiles.data ?? [],
    assignments: assignments.data ?? [],
  };
}

export async function submitClinicalReview(input: { recordType: "intake" | "monthly_check_in"; recordId: string; summary: string; safetyFlags: string[] }) {
  const parsed = z.object({
    recordType: z.enum(["intake", "monthly_check_in"]),
    recordId: z.string().uuid(),
    summary: z.string().trim().min(1).max(10000),
    safetyFlags: z.array(z.string().trim().min(1).max(300)).max(30),
  }).parse(input);
  const userId = await requireUserId();
  await assertReviewer(userId);
  const table = parsed.recordType === "intake" ? "clinic_intakes" : "clinic_monthly_check_ins";
  const { data: record, error: recordError } = await supabase.from(table).select("id, user_id").eq("id", parsed.recordId).single();
  if (recordError || !record) throw new Error("The clinical record is unavailable or you are not assigned to this client.");
  if (!canReviewClinicalRecord(userId, record.user_id)) throw new Error("You cannot review your own clinical submission.");
  const { data: review, error } = await supabase.from("clinical_reviews").insert({
    client_id: record.user_id, record_type: parsed.recordType, record_id: parsed.recordId,
    reviewer_id: userId, summary: parsed.summary, safety_flags: parsed.safetyFlags,
  }).select("id, created_at").single();
  if (error || !review) throw new Error("Unable to save your clinical review.");
  const { error: auditError } = await supabase.from("clinical_audit_events").insert({
    client_id: record.user_id, actor_id: userId, record_type: "review", record_id: review.id,
    action: "clinical_review_submitted", details: { reviewed_record_type: parsed.recordType, reviewed_record_id: parsed.recordId },
  });
  if (auditError) throw new Error("Your review was saved, but its audit event could not be recorded.");
  return review;
}

/* ---------------------------------------------------------------- care hub */

export async function loadCareHub(): Promise<CareHubData | null> {
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return null;
  const today = localDate();
  const weekAgo = localDate(new Date(Date.now() - 6 * 86400000));
  const { data: plan } = await supabase.from("treatment_plans").select("id, version, title, summary, goals, published_at").eq("client_id", uid).eq("status", "published").order("version", { ascending: false }).limit(1).maybeSingle();
  const [sup, doses, results, appts, habits, custom, customTicks] = await Promise.all([
    plan ? supabase.from("plan_supplements").select("id, name, dose, timing, notes, instructions, ingredients").eq("plan_id", plan.id).order("sort_order") : Promise.resolve({ data: [] as CareSupplement[] }),
    supabase.from("supplement_doses").select("supplement_id, taken_on").eq("client_id", uid).gte("taken_on", weekAgo),
    supabase.from("lab_results").select("id, test_name, value, unit, reference_range, flag, taken_on, practitioner_note").eq("client_id", uid).order("taken_on", { ascending: false }),
    supabase.from("appointment_requests").select("id, preferred_time, reason, status, practitioner_note, created_at").eq("client_id", uid).order("created_at", { ascending: false }),
    supabase.from("plan_habit_completions").select("habit_index, plan_id").eq("client_id", uid).eq("completed_on", today),
    supabase.from("clinic_custom_habits").select("id, title").eq("client_id", uid).order("created_at"),
    supabase.from("clinic_custom_habit_completions").select("habit_id").eq("client_id", uid).eq("completed_on", today),
  ]);
  const supplements = (sup.data ?? []) as CareSupplement[];
  const ids = new Set(supplements.map((s) => s.id));
  const planDoses = ((doses.data ?? []) as Array<{ supplement_id: string; taken_on: string }>).filter((d) => ids.has(d.supplement_id));
  const ticks = (customTicks.data ?? []) as Array<{ habit_id: string }>;
  return {
    plan: plan ?? null,
    supplements,
    customHabits: ((custom.data ?? []) as Array<{ id: string; title: string }>).map((h) => ({ ...h, done: ticks.some((t) => t.habit_id === h.id) })),
    takenToday: planDoses.filter((d) => d.taken_on === today).map((d) => d.supplement_id),
    dosesLast7: planDoses.length,
    habitsToday: ((habits.data ?? []) as Array<{ habit_index: number; plan_id: string }>).filter((h) => h.plan_id === plan?.id).map((h) => h.habit_index),
    results: (results.data ?? []) as CareResult[],
    appointments: appts.data ?? [],
    messages: [],
    selfId: uid,
  };
}

export async function applyReviewedResults(input: { clientId: string; reviewed: true; rows: ImportedResult[] }) {
  const data = z.object({ clientId: z.string().uuid(), reviewed: z.literal(true), rows: importedResultSchema.array().min(1).max(200) }).parse(input);
  const userId = await requireUserId();
  if (data.clientId === userId) throw new Error("You cannot manage your own clinical results.");
  const access = await supabase.rpc("has_clinical_access", { _client_id: data.clientId });
  if (access.error || !access.data) throw new Error("You are not assigned to this client.");
  const { error } = await supabase.from("lab_results").insert(data.rows.map((r) => ({ ...r, client_id: data.clientId, created_by: userId })));
  if (error) throw new Error("Results could not be applied. Check your access and the report dates.");
  return { applied: data.rows.length };
}

const productSchema = z.object({ name: z.string().trim().min(1).max(160), dose: z.string().max(160), timing: z.string().max(160), notes: z.string().max(4000), instructions: z.string().max(4000), ingredients: z.string().max(4000) });

export async function saveProductDetails(input: { clientId: string; planId: string; id?: string; product: z.input<typeof productSchema> }) {
  const data = z.object({ clientId: z.string().uuid(), planId: z.string().uuid(), id: z.string().uuid().optional(), product: productSchema }).parse(input);
  const userId = await requireUserId();
  if (data.clientId === userId) throw new Error("You cannot manage your own clinical products.");
  const access = await supabase.rpc("has_clinical_access", { _client_id: data.clientId });
  if (access.error || !access.data) throw new Error("You are not assigned to this client.");
  const plan = await supabase.from("treatment_plans").select("id").eq("id", data.planId).eq("client_id", data.clientId).maybeSingle();
  if (plan.error || !plan.data) throw new Error("This treatment plan is unavailable.");
  const product = { ...data.product, ingredients: /pod/i.test(data.product.name) ? data.product.ingredients : "" };
  const result = data.id
    ? await supabase.from("plan_supplements").update(product).eq("id", data.id).eq("plan_id", data.planId).eq("client_id", data.clientId).select("id").single()
    : await supabase.from("plan_supplements").insert({ ...product, client_id: data.clientId, plan_id: data.planId }).select("id").single();
  if (result.error) throw new Error("Product details could not be saved.");
  return result.data;
}

/* ---------------------------------------------------------------- custom habits */

async function assertHabitAccess(userId: string, clientId: string, message: string) {
  const own = userId === clientId;
  const access = own
    ? await supabase.rpc("has_area_access", { _area: "clinic" })
    : await supabase.rpc("has_clinical_access", { _client_id: clientId });
  if (access.error || !canAddCustomHabit(userId, clientId, own && Boolean(access.data), !own && Boolean(access.data))) throw new Error(message);
}

export async function addClinicHabit(input: { clientId: string; title: string }) {
  const title = customHabitTitle.parse(input.title);
  const userId = await requireUserId();
  await assertHabitAccess(userId, input.clientId, "You cannot add a habit for this client.");
  const result = await supabase.from("clinic_custom_habits").insert({ client_id: input.clientId, title, created_by: userId }).select("id, title").single();
  if (result.error) throw new Error("Your habit could not be saved. Please try again.");
  return result.data;
}

export async function updateClinicHabit(input: { id: string; clientId: string; title: string }) {
  const title = customHabitTitle.parse(input.title);
  const userId = await requireUserId();
  await assertHabitAccess(userId, input.clientId, "You cannot change habits for this client.");
  const result = await supabase.from("clinic_custom_habits").update({ title }).eq("id", input.id).eq("client_id", input.clientId).select("id, title").single();
  if (result.error) throw new Error("Your habit could not be updated. Please try again.");
  return result.data;
}

export async function deleteClinicHabit(input: { id: string; clientId: string }) {
  const userId = await requireUserId();
  await assertHabitAccess(userId, input.clientId, "You cannot change habits for this client.");
  const result = await supabase.from("clinic_custom_habits").delete().eq("id", input.id).eq("client_id", input.clientId).select("id");
  if (result.error || !result.data?.length) throw new Error("Your habit could not be deleted. Please try again.");
  return { ok: true };
}

/* ---------------------------------------------------------------- library */

export type LibraryDocument = { id: string; title: string; description: string; file_name: string; storage_path: string; created_at: string };

export async function getClinicLibrary(): Promise<{ documents: LibraryDocument[]; isAdmin: boolean }> {
  const userId = await requireUserId();
  const [admin, approval] = await Promise.all([
    supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
    supabase.rpc("has_area_access", { _area: "clinic" }),
  ]);
  if (admin.error || approval.error) throw new Error("Unable to check Library access.");
  if (!admin.data && !approval.data) throw new Error("Clinic approval is required.");
  const { data, error } = await supabase.from("clinic_library_documents").select("id, title, description, file_name, storage_path, created_at").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return { documents: (data ?? []) as LibraryDocument[], isAdmin: admin.data === true };
}

/* ---------------------------------------------------------------- monitoring */

export async function getHubMonitoring(): Promise<{ clients: MonitoredClient[] }> {
  const userId = await requireUserId();
  const [admin, prac] = await Promise.all([
    supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
    supabase.rpc("has_role", { _user_id: userId, _role: "practitioner" }),
  ]);
  if (!admin.data && !prac.data) throw new Error("Only administrators and practitioners can view client monitoring.");
  const since = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const plans = await supabase.from("treatment_plans").select("id, client_id, goals, version").eq("status", "published").neq("client_id", userId).order("version", { ascending: false });
  if (plans.error) throw new Error("Unable to load treatment plans.");
  const latest = new Map<string, { id: string; goals: string[] }>();
  for (const p of plans.data ?? []) if (!latest.has(p.client_id)) latest.set(p.client_id, { id: p.id, goals: p.goals ?? [] });
  const ids = [...latest.keys()];
  if (!ids.length) return { clients: [] };
  const planIds = [...latest.values()].map((p) => p.id);
  const [profiles, supps, habits, doses, custom, customTicks] = await Promise.all([
    supabase.from("profiles").select("id, display_name").in("id", ids),
    supabase.from("plan_supplements").select("id, plan_id, name, sort_order").in("plan_id", planIds),
    supabase.from("plan_habit_completions").select("client_id, plan_id, habit_index, completed_on").in("plan_id", planIds).gte("completed_on", since),
    supabase.from("supplement_doses").select("client_id, supplement_id, taken_on").in("client_id", ids).gte("taken_on", since),
    supabase.from("clinic_custom_habits").select("id, client_id, title, created_at").in("client_id", ids),
    supabase.from("clinic_custom_habit_completions").select("habit_id, completed_on").in("client_id", ids).gte("completed_on", since),
  ]);
  if (profiles.error || supps.error || habits.error || doses.error || custom.error || customTicks.error) throw new Error("Unable to load client activity.");
  const sydneyDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" });
  const clients: MonitoredClient[] = ids.map((id) => {
    const plan = latest.get(id);
    if (!plan) throw new Error("This client's plan is unavailable.");
    const planSupps = (supps.data ?? []).filter((s) => s.plan_id === plan.id).sort((a, b) => a.sort_order - b.sort_order);
    const suppIndex = new Map(planSupps.map((s, i) => [s.id as string, i]));
    return {
      id,
      name: (profiles.data ?? []).find((p) => p.id === id)?.display_name ?? "Client",
      habitCount: plan.goals.length,
      supplementCount: planSupps.length,
      habitNames: plan.goals,
      supplementNames: planSupps.map((s) => s.name as string),
      customHabits: (custom.data ?? []).filter((h) => h.client_id === id).map((h) => ({
        id: h.id, title: h.title, createdOn: sydneyDate.format(new Date(h.created_at)),
        completedDates: (customTicks.data ?? []).filter((t) => t.habit_id === h.id).map((t) => t.completed_on as string),
      })),
      habitTicks: (habits.data ?? []).filter((h) => h.client_id === id && h.plan_id === plan.id).map((h) => ({ habit_index: h.habit_index as number, completed_on: h.completed_on as string })),
      doseTicks: (doses.data ?? []).filter((d) => d.client_id === id && suppIndex.has(d.supplement_id)).map((d) => ({ completed_on: d.taken_on as string, supplement_index: suppIndex.get(d.supplement_id) })),
    };
  });
  return { clients };
}

/* ---------------------------------------------------------------- settings */

export async function getReminderPreference(): Promise<ReminderPreference> {
  const userId = await requireUserId();
  const { data, error } = await supabase.from("reminder_preferences").select("daily_enabled, reminder_time, time_zone").eq("user_id", userId).maybeSingle();
  if (error) throw new Error("Unable to load reminder settings.");
  return data ? reminderSchema.parse(data) : DEFAULT_REMINDER;
}

export async function saveReminderPreference(preference: ReminderPreference) {
  const data = reminderSchema.parse(preference);
  const userId = await requireUserId();
  const { error } = await supabase.from("reminder_preferences").upsert({ user_id: userId, ...data });
  if (error) throw new Error("Unable to save reminder settings.");
  return data;
}

/* ---------------------------------------------------------------- admin testimonials */

export type Testimonial = {
  id: string; user_id: string; rating: number; display_name: string | null; headline: string | null; story: string;
  permission_to_publish: boolean; status: "pending" | "approved" | "rejected"; moderated_at: string | null; created_at: string;
};

export async function listTestimonials(status: "pending" | "approved" | "rejected" | "all"): Promise<Testimonial[]> {
  const userId = await requireUserId();
  await assertAdmin(userId);
  let q = supabase.from("testimonials").select("*").order("created_at", { ascending: false });
  if (status !== "all") q = q.eq("status", status);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as Testimonial[];
}

export async function moderateTestimonial(id: string, action: "approve" | "reject") {
  const userId = await requireUserId();
  await assertAdmin(userId);
  const status = action === "approve" ? "approved" : "rejected";
  const { error } = await supabase.from("testimonials").update({ status, moderated_at: new Date().toISOString(), moderated_by: userId }).eq("id", id);
  if (error) throw new Error(error.message);
  return { ok: true, status };
}
