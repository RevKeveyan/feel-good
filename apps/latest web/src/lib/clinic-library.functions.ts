import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getClinicLibrary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [admin, approval] = await Promise.all([
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
      context.supabase.rpc("has_area_access", { _area: "clinic" }),
    ]);
    if (admin.error || approval.error) throw new Error("Unable to check Library access.");
    if (!admin.data && !approval.data) throw new Error("Clinic approval is required.");
    const { data, error } = await context.supabase.from("clinic_library_documents").select("id, title, description, file_name, storage_path, created_at").order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { documents: data, isAdmin: admin.data === true };
  });