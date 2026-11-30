import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { importedResultSchema } from "@/lib/result-import";

export const applyReviewedResults = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ clientId: z.string().uuid(), reviewed: z.literal(true), rows: importedResultSchema.array().min(1).max(200) }).parse(input))
  .handler(async ({ data, context }) => {
    if (data.clientId === context.userId) throw new Error("You cannot manage your own clinical results.");
    const access = await context.supabase.rpc("has_clinical_access", { _client_id: data.clientId });
    if (access.error || !access.data) throw new Error("You are not assigned to this client.");
    const { error } = await context.supabase.from("lab_results").insert(data.rows.map((r) => ({ ...r, client_id: data.clientId, created_by: context.userId })));
    if (error) throw new Error("Results could not be applied. Check your access and the report dates.");
    return { applied: data.rows.length };
  });

export const saveProductDetails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ clientId: z.string().uuid(), planId: z.string().uuid(), id: z.string().uuid().optional(), product: z.object({ name: z.string().trim().min(1).max(160), dose: z.string().max(160), timing: z.string().max(160), notes: z.string().max(4000), instructions: z.string().max(4000), ingredients: z.string().max(4000) }) }).parse(input))
  .handler(async ({ data, context }) => {
    if (data.clientId === context.userId) throw new Error("You cannot manage your own clinical products.");
    const access = await context.supabase.rpc("has_clinical_access", { _client_id: data.clientId });
    if (access.error || !access.data) throw new Error("You are not assigned to this client.");
    const plan = await context.supabase.from("treatment_plans").select("id").eq("id", data.planId).eq("client_id", data.clientId).maybeSingle();
    if (plan.error || !plan.data) throw new Error("This treatment plan is unavailable.");
    const product = { ...data.product, ingredients: /pod/i.test(data.product.name) ? data.product.ingredients : "" };
    const result = data.id
      ? await context.supabase.from("plan_supplements").update(product).eq("id", data.id).eq("plan_id", data.planId).eq("client_id", data.clientId).select("id").single()
      : await context.supabase.from("plan_supplements").insert({ ...product, client_id: data.clientId, plan_id: data.planId }).select("id").single();
    if (result.error) throw new Error("Product details could not be saved.");
    return result.data;
  });