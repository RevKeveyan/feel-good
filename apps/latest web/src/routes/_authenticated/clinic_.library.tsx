import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClinicLibraryView } from "@/components/ClinicLibraryView";
import { getClinicLibrary } from "@/lib/clinic-library.functions";
import { supabase } from "@/integrations/supabase/client";
import { getAppAccess } from "@/lib/area-access.functions";
import { requireAreaApproval } from "@/lib/area-access.guard";

const libraryQuery = queryOptions({ queryKey: ["clinic-library"], queryFn: () => getClinicLibrary() });
export const Route = createFileRoute("/_authenticated/clinic_/library")({
  beforeLoad: async () => { const access = await getAppAccess(); if (!access.isAdmin) await requireAreaApproval("clinic"); },
  loader: ({ context }) => context.queryClient.ensureQueryData(libraryQuery),
  head: () => ({ meta: [
    { title: "Clinic Library, The Feel Good Society" }, { name: "description", content: "Private health and wellbeing PDF resources for approved Clinic clients." },
    { property: "og:title", content: "Clinic Library, The Feel Good Society" }, { property: "og:description", content: "Read your Clinic health and wellbeing resources." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" },
  ] }), component: LibraryPage,
});
function LibraryPage() {
  const { data, refetch } = useSuspenseQuery(libraryQuery);
  return <ClinicLibraryView documents={data.documents} isAdmin={data.isAdmin} back={<Button asChild variant="ghost"><Link to="/clinic/care"><ChevronLeft /> Feel Good Hub</Link></Button>} onOpen={async (doc) => {
    const { data: signed, error } = await supabase.storage.from("clinic-library").createSignedUrl(doc.storage_path, 120);
    if (error || !signed) throw new Error("Unable to open PDF.");
    return signed.signedUrl;
  }} onRename={async (doc, title, description) => {
    const { data: updated, error } = await supabase.from("clinic_library_documents").update({ title, description }).eq("id", doc.id).select("id");
    if (error || !updated?.length) throw new Error("Only administrators can edit Library PDFs.");
    await refetch();
  }} onRemove={async (doc) => {
    const { error } = await supabase.from("clinic_library_documents").delete().eq("id", doc.id); if (error) throw new Error(error.message);
    const { error: storageError } = await supabase.storage.from("clinic-library").remove([doc.storage_path]);
    await refetch(); if (storageError) throw new Error("PDF removed from Library, but file cleanup needs a retry.");
  }} />;
}