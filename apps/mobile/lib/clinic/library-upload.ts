import * as FileSystem from "expo-file-system/legacy";
import * as Crypto from "expo-crypto";
import { decode } from "base64-arraybuffer";
import { supabase } from "@/lib/supabase";
import { validateLibraryPdf } from "@/lib/clinic/clinic-library";

/** Web `src/lib/clinic-library-upload.ts`. */
export async function uploadLibraryPdf(file: { uri: string; name: string; size: number; type: string }) {
  const invalid = validateLibraryPdf(file); if (invalid) throw new Error(invalid);
  const base64 = await FileSystem.readAsStringAsync(file.uri, { encoding: FileSystem.EncodingType.Base64 });
  const bytes = decode(base64);
  if (String.fromCharCode(...new Uint8Array(bytes.slice(0, 5))) !== "%PDF-") throw new Error("This file isn't a valid PDF.");
  const { data: auth, error: authError } = await supabase.auth.getUser(); if (authError || !auth.user) throw new Error("Sign in to upload.");
  const id = Crypto.randomUUID(); const path = `${id}/document.pdf`;
  const { error: uploadError } = await supabase.storage.from("clinic-library").upload(path, bytes, { contentType: "application/pdf" });
  if (uploadError) throw new Error(uploadError.message);
  const { error } = await supabase.from("clinic_library_documents").insert({ id, title: file.name.replace(/\.pdf$/i, "").slice(0, 160) || "Untitled PDF", file_name: file.name, storage_path: path, uploaded_by: auth.user.id });
  if (error) { await supabase.storage.from("clinic-library").remove([path]); throw new Error(error.message); }
}
