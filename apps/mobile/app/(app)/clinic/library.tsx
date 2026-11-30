import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Btn, I } from "@/components/tw";
import { ClinicLibraryView } from "@/components/web/ClinicLibraryView";
import { WebPage } from "@/components/web/common";
import { ChevronLeft } from "@/components/ui/icons";
import { supabase } from "@/lib/supabase";
import { getClinicLibrary, type LibraryDocument } from "@/lib/clinic/api";
import { notify } from "@/lib/notify";

/** Web `/clinic/library`. */
export default function LibraryScreen() {
  const [data, setData] = useState<{ documents: LibraryDocument[]; isAdmin: boolean } | null>(null);
  const refetch = useCallback(async () => setData(await getClinicLibrary()), []);
  useFocusEffect(useCallback(() => {
    void refetch().catch((e) => { notify.error(e instanceof Error ? e.message : "Unable to open Library."); router.replace("/(app)/choose"); });
  }, [refetch]));
  if (!data) return <WebPage />;
  return (
    <WebPage>
      <ClinicLibraryView
        documents={data.documents}
        isAdmin={data.isAdmin}
        back={<Btn variant="ghost" cls="self-start" onPress={() => router.push("/(app)/clinic/care")}><I as={ChevronLeft} size={16} /> Feel Good Hub</Btn>}
        onOpen={async (doc) => {
          const { data: signed, error } = await supabase.storage.from("clinic-library").createSignedUrl(doc.storage_path, 120);
          if (error || !signed) throw new Error("Unable to open PDF.");
          return signed.signedUrl;
        }}
        onRename={async (doc, title, description) => {
          const { data: updated, error } = await supabase.from("clinic_library_documents").update({ title, description }).eq("id", doc.id).select("id");
          if (error || !updated?.length) throw new Error("Only administrators can edit Library PDFs.");
          await refetch();
        }}
        onRemove={async (doc) => {
          const { error } = await supabase.from("clinic_library_documents").delete().eq("id", doc.id); if (error) throw new Error(error.message);
          const { error: storageError } = await supabase.storage.from("clinic-library").remove([doc.storage_path]);
          await refetch(); if (storageError) throw new Error("PDF removed from Library, but file cleanup needs a retry.");
        }}
      />
    </WebPage>
  );
}
