import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import * as FileSystem from "expo-file-system/legacy";
import * as Crypto from "expo-crypto";
import { decode } from "base64-arraybuffer";
import { T, V } from "@/components/tw";
import { ClientUploads, ClinicView, type ClientUpload, type PickedFile } from "@/components/web/ClinicView";
import { WebPage } from "@/components/web/common";
import { supabase } from "@/lib/supabase";
import { getMyClinicFormStatus } from "@/lib/clinic/api";
import { validateClientFile } from "@/lib/clinic/client-uploads";
import type { ClinicFormStatus } from "@/lib/clinic/clinic-availability";

/** Web `/clinic/forms`. */
export default function ClinicFormsScreen() {
  const [status, setStatus] = useState<ClinicFormStatus | null>(null);
  const [files, setFiles] = useState<ClientUpload[]>([]);

  const loadFiles = useCallback(async () => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    const { data } = await supabase.from("client_documents").select("id, kind, file_name, storage_path").eq("user_id", auth.user.id).like("kind", "client_upload:%");
    const out: ClientUpload[] = [];
    for (const d of data ?? []) {
      const { data: s } = await supabase.storage.from("clinic-docs").createSignedUrl(d.storage_path, 3600);
      out.push({ id: d.id, file_name: d.file_name ?? "Document", ...(s?.signedUrl ? { url: s.signedUrl } : {}) });
    }
    setFiles(out);
  }, []);

  useFocusEffect(useCallback(() => {
    void getMyClinicFormStatus().then(setStatus).catch(() => router.replace("/(app)/choose"));
    void loadFiles();
  }, [loadFiles]));

  async function uploadFile(file: PickedFile) {
    const validation = validateClientFile(file);
    if (validation) throw new Error(validation);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) throw new Error("Sign in to upload documents.");
    const id = Crypto.randomUUID();
    const path = `${auth.user.id}/uploads/${id}/${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const base64 = await FileSystem.readAsStringAsync(file.uri, { encoding: FileSystem.EncodingType.Base64 });
    const { error: uploadError } = await supabase.storage.from("clinic-docs").upload(path, decode(base64), { contentType: file.type });
    if (uploadError) throw new Error("The file could not be uploaded. Please try again.");
    const { error } = await supabase.from("client_documents").insert({ id, user_id: auth.user.id, kind: `client_upload:${id}`, file_name: file.name, storage_path: path, uploaded_by: auth.user.id });
    if (error) { await supabase.storage.from("clinic-docs").remove([path]); throw new Error("The document could not be saved. Please try again."); }
    await loadFiles();
  }

  return (
    <WebPage>
      {status && (
        <ClinicView
          {...status}
          uploads={<ClientUploads files={files} onUpload={uploadFile} />}
          headerStart={<V onPress={() => router.push("/(app)/choose")}><T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">← App areas</T></V>}
        />
      )}
    </WebPage>
  );
}
