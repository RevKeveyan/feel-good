import { createFileRoute, Link, Navigate, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ClinicView } from "@/components/ClinicView";
import { supabase } from "@/integrations/supabase/client";
import { requireAreaApproval } from "@/lib/area-access.guard";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getMyClinicFormStatus } from "@/lib/clinic-availability.functions";
import { ClientUploads, type ClientUpload } from "@/components/ClientUploads";
import { validateClientFile } from "@/lib/client-uploads";

const clinicStatusQuery = queryOptions({ queryKey: ["clinic-form-status"], queryFn: () => getMyClinicFormStatus(), staleTime: 0 });

export const Route = createFileRoute("/_authenticated/clinic_/forms")({
  beforeLoad: () => requireAreaApproval("clinic"),
  loader: async ({ context }) => {
    const status = await context.queryClient.ensureQueryData(clinicStatusQuery);
    if (status === null) throw redirect({ to: "/clinic", replace: true });
    return status;
  },
  head: () => ({
    meta: [
      { title: "Clinic forms, The Feel Good Society" },
      { name: "description", content: "Your intake form, monthly check-in and your own uploaded documents." },
      { property: "og:title", content: "Clinic forms, The Feel Good Society" },
      { property: "og:description", content: "Your intake form, latest pathology report and treatment plan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ClinicFormsPage,
});

function ClinicFormsPage() {
  const { data: status } = useSuspenseQuery(clinicStatusQuery);
  const [files, setFiles] = useState<ClientUpload[]>([]);

  useEffect(() => {
    void loadFiles();
  }, []);

  async function loadFiles() {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data } = await supabase
        .from("client_documents")
        .select("kind, storage_path")
        .eq("user_id", auth.user.id)
        .like("kind", "client_upload:%");
      const out: ClientUpload[] = [];
      for (const d of data ?? []) {
        const { data: s } = await supabase.storage.from("clinic-docs").createSignedUrl(d.storage_path, 3600);
        const { data: record } = await supabase.from("client_documents").select("id, file_name").eq("user_id", auth.user.id).eq("kind", d.kind).single();
        if (record) out.push({ id: record.id, file_name: record.file_name ?? "Document", ...(s?.signedUrl ? { url: s.signedUrl } : {}) });
      }
      setFiles(out);
  }

  async function uploadFile(file: File) {
    const validation = validateClientFile(file);
    if (validation) throw new Error(validation);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) throw new Error("Sign in to upload documents.");
    const id = crypto.randomUUID();
    const path = `${auth.user.id}/uploads/${id}/${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error: uploadError } = await supabase.storage.from("clinic-docs").upload(path, file, { contentType: file.type });
    if (uploadError) throw new Error("The file could not be uploaded. Please try again.");
    const { error } = await supabase.from("client_documents").insert({ id, user_id: auth.user.id, kind: `client_upload:${id}`, file_name: file.name, storage_path: path, uploaded_by: auth.user.id });
    if (error) { await supabase.storage.from("clinic-docs").remove([path]); throw new Error("The document could not be saved. Please try again."); }
    await loadFiles();
  }

  if (status === null) return <Navigate to="/clinic" replace />;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-md mx-auto">
        <ClinicView
          {...status}
          uploads={<ClientUploads files={files} onUpload={uploadFile} />}
          headerStart={<Link to="/app" className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">← App areas</Link>}
        />
      </div>
    </div>
  );
}
