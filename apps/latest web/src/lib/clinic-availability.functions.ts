import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { clinicFormStatusSchema } from "@/lib/clinic-availability";

export const getMyClinicFormStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("get_my_clinic_form_status");
    if (error) throw new Error("Unable to load your Clinic form dates.");
    return clinicFormStatusSchema.parse(data);
  });