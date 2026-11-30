import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canAddCustomHabit, customHabitTitle } from "@/lib/clinic-custom-habits";

export const addClinicHabit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ clientId: z.string().uuid(), title: customHabitTitle }).parse(input))
  .handler(async ({ data, context }) => {
    const own = context.userId === data.clientId;
    const access = own
      ? await context.supabase.rpc("has_area_access", { _area: "clinic" })
      : await context.supabase.rpc("has_clinical_access", { _client_id: data.clientId });
    if (access.error || !canAddCustomHabit(context.userId, data.clientId, own && Boolean(access.data), !own && Boolean(access.data))) throw new Error("You cannot add a habit for this client.");
    const result = await context.supabase.from("clinic_custom_habits").insert({ client_id: data.clientId, title: data.title, created_by: context.userId }).select("id, title").single();
    if (result.error) throw new Error("Your habit could not be saved. Please try again.");
    return result.data;
  });

async function assertHabitAccess(context: { userId: string; supabase: any }, clientId: string) {
  const own = context.userId === clientId;
  const access = own
    ? await context.supabase.rpc("has_area_access", { _area: "clinic" })
    : await context.supabase.rpc("has_clinical_access", { _client_id: clientId });
  if (access.error || !canAddCustomHabit(context.userId, clientId, own && Boolean(access.data), !own && Boolean(access.data))) throw new Error("You cannot change habits for this client.");
}

export const updateClinicHabit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), clientId: z.string().uuid(), title: customHabitTitle }).parse(input))
  .handler(async ({ data, context }) => {
    await assertHabitAccess(context, data.clientId);
    const result = await context.supabase.from("clinic_custom_habits").update({ title: data.title }).eq("id", data.id).eq("client_id", data.clientId).select("id, title").single();
    if (result.error) throw new Error("Your habit could not be updated. Please try again.");
    return result.data;
  });

export const deleteClinicHabit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), clientId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertHabitAccess(context, data.clientId);
    const result = await context.supabase.from("clinic_custom_habits").delete().eq("id", data.id).eq("client_id", data.clientId).select("id");
    if (result.error || !result.data?.length) throw new Error("Your habit could not be deleted. Please try again.");
    return { ok: true };
  });
