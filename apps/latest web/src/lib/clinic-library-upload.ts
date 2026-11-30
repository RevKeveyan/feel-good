import { supabase } from "@/integrations/supabase/client";
import { validateLibraryPdf } from "@/lib/clinic-library";

export async function uploadLibraryPdf(file: File) {
  const invalid = validateLibraryPdf(file); if (invalid) throw new Error(invalid);
  if (new TextDecoder().decode(await file.slice(0, 5).arrayBuffer()) !== "%PDF-") throw new Error("This file isn't a valid PDF.");
  const { data: auth, error: authError } = await supabase.auth.getUser(); if (authError || !auth.user) throw new Error("Sign in to upload.");
  const id = crypto.randomUUID(); const path = `${id}/document.pdf`;
  const { error: uploadError } = await supabase.storage.from("clinic-library").upload(path, file, { contentType: "application/pdf" });
  if (uploadError) throw new Error(uploadError.message);
  const { error } = await supabase.from("clinic_library_documents").insert({ id, title: file.name.replace(/\.pdf$/i, "").slice(0, 160) || "Untitled PDF", file_name: file.name, storage_path: path, uploaded_by: auth.user.id });
  if (error) { await supabase.storage.from("clinic-library").remove([path]); throw new Error(error.message); }
}
