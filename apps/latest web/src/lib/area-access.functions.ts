import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const areaSchema = z.enum(["challenge", "clinic"]);

export const getAppAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [access, adminRole, practitionerRole] = await Promise.all([
      context.supabase.from("app_area_access").select("area, status").eq("user_id", context.userId),
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "practitioner" }),
    ]);
    if (access.error) throw new Error(access.error.message);
    if (adminRole.error) throw new Error(adminRole.error.message);
    if (practitionerRole.error) throw new Error(practitionerRole.error.message);
    return { access: access.data, isAdmin: adminRole.data === true, isPractitioner: practitionerRole.data === true };
  });

export const checkAreaAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => areaSchema.parse(value))
  .handler(async ({ context, data }) => {
    const { data: allowed, error } = await context.supabase.rpc("has_area_access", { _area: data });
    if (error) throw new Error(error.message);
    return allowed === true;
  });

export const requestAreaAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => areaSchema.parse(value))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.rpc("request_area_access", { _area: data });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listMemberAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError || !isAdmin) throw new Error("Forbidden: admin role required");
    const [members, access] = await Promise.all([
      context.supabase.rpc("list_registration_members"),
      context.supabase.from("app_area_access").select("user_id, area, status, requested_at"),
    ]);
    if (access.error) throw new Error(access.error.message);
    if (members.error?.code === "PGRST202") {
      const { data, error } = await context.supabase.from("profiles").select("id, display_name").order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return { profiles: data.map((profile) => ({ ...profile, email: null })), access: access.data };
    }
    if (members.error) throw new Error(members.error.message);
    return { profiles: members.data, access: access.data };
  });

export const reviewMemberAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => z.object({ userId: z.string().uuid(), area: areaSchema, status: z.enum(["approved", "declined", "pending"]) }).parse(value))
  .handler(async ({ context, data }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError || !isAdmin) throw new Error("Forbidden: admin role required");
    const { error } = await context.supabase.from("app_area_access").upsert({
      user_id: data.userId, area: data.area, status: data.status,
      reviewed_by: context.userId, reviewed_at: new Date().toISOString(),
    }, { onConflict: "user_id,area" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
