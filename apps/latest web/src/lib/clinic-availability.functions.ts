import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { clinicFormStatusSchema } from "@/lib/clinic-availability";

const clinicDocumentKinds = [
  { kind: "pathology", legacyKind: "pathology", title: "Recent pathology results" },
  { kind: "treatment_plan", legacyKind: "treatment", title: "Treatment plan" },
  { kind: "personalised_pod", legacyKind: "supplements", title: "Personalised pod details" },
] as const;

type LegacyClinicDatabase = Database & {
  public: {
    Tables: {
      clinic_documents: {
        Row: { user_id: string; doc_type: string; storage_path: string };
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
  };
};

export const getMyClinicFormStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("get_my_clinic_form_status");
    if (error?.code === "PGRST202") return null;
    if (error) throw new Error("Unable to load your Clinic form dates.");
    return clinicFormStatusSchema.parse(data);
  });

export const getMyClinicDocuments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context: { supabase, userId } }) => {
    const approval = await supabase.rpc("has_area_access", { _area: "clinic" });
    if (approval.error || approval.data !== true) throw new Error("Clinic approval is required.");

    const legacyClient = supabase as unknown as SupabaseClient<LegacyClinicDatabase>;
    const [documents, legacy] = await Promise.all([
      supabase.from("client_documents").select("kind, storage_path").eq("user_id", userId)
        .in("kind", clinicDocumentKinds.map((document) => document.kind)),
      legacyClient.from("clinic_documents").select("doc_type, storage_path").eq("user_id", userId),
    ]);
    if (documents.error && legacy.error) return null;

    return clinicDocumentKinds.map(({ kind, legacyKind, title }) => {
      const path = documents.data?.find((row) => row.kind === kind)?.storage_path
        ?? legacy.data?.find((row) => row.doc_type === legacyKind)?.storage_path;
      return { kind, title, path: path?.startsWith(`${userId}/`) ? path : null };
    });
  });
