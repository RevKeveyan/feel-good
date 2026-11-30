import { useState, type ReactNode } from "react";
import * as DocumentPicker from "expo-document-picker";
import * as WebBrowser from "expo-web-browser";
import { Btn, Field, I, PageLogoRow, T, V } from "@/components/tw";
import { ClinicHomeButton } from "@/components/web/common";
import { BookOpen, FileText, LoaderCircle, Pencil, Trash2, Upload } from "@/components/ui/icons";
import { canUploadLibrary, validateLibraryPdf } from "@/lib/clinic/clinic-library";
import type { LibraryDocument } from "@/lib/clinic/api";

export type { LibraryDocument };
export type PickedPdf = { uri: string; name: string; size: number; type: string };

/** Web `PdfThumbnail` frame (h-32 w-24). Phones show the PDF mark instead of rendering page one. */
function PdfThumbnail() {
  return (
    <V cls="relative h-32 w-24 shrink-0 overflow-hidden rounded-md bg-background ring-1 ring-foreground/10 items-center justify-center" accessibilityLabel="PDF preview">
      <I as={FileText} cls="size-6 text-primary" />
    </V>
  );
}

/** Web `components/ClinicLibraryView.tsx`. */
export function ClinicLibraryView({ documents, isAdmin, back, onRemove, onOpen, onRename, onHome }: {
  documents: LibraryDocument[]; isAdmin: boolean; back: ReactNode; onHome?: () => void;
  onRemove: (document: LibraryDocument) => Promise<void>; onOpen: (document: LibraryDocument) => Promise<string>;
  onRename: (document: LibraryDocument, title: string, description: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [opening, setOpening] = useState("");
  const [removeId, setRemoveId] = useState("");
  const [renameId, setRenameId] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const uploadAllowed = canUploadLibrary(isAdmin);
  const field = "min-h-11 w-full rounded-xl border border-border bg-background px-3 text-base";
  return (
    <V cls="space-y-5 p-6">
      <PageLogoRow>{back}<T h cls="mt-2 font-display italic">Library</T></PageLogoRow>
      <T cls="text-sm text-muted-foreground">Your health and wellbeing resources.</T>
      {status ? <T cls="text-sm">{status}</T> : null}
      {documents.length === 0 ? (
        <V cls="py-8 items-center"><I as={BookOpen} cls="size-8 text-primary" /><T cls="mt-3 text-sm text-muted-foreground text-center">No Library PDFs yet.</T></V>
      ) : (
        <V cls="space-y-3">
          {documents.map((d) => (
            <V key={d.id} cls="rounded-lg border border-border bg-card p-4">
              <V cls="flex-row items-start gap-3">
                <PdfThumbnail />
                <V cls="min-w-0 flex-1">
                  <T cls="text-sm font-semibold">{d.title}</T>
                  {d.description ? <T cls="mt-1 text-xs text-muted-foreground">{d.description}</T> : uploadAllowed ? <T cls="mt-1 text-xs italic text-muted-foreground">No description yet.</T> : null}
                </V>
              </V>
              <V cls="mt-3 flex-row gap-2">
                <Btn variant="outline" cls="min-h-11 flex-1 rounded-full" disabled={opening === d.id} onPress={async () => {
                  setOpening(d.id);
                  try { await WebBrowser.openBrowserAsync(await onOpen(d)); }
                  catch (e) { setStatus(e instanceof Error ? e.message : "Unable to open PDF."); }
                  finally { setOpening(""); }
                }}>Open PDF</Btn>
                {uploadAllowed && <Btn variant="ghost" size="icon" accessibilityLabel={`Edit ${d.title}`} onPress={() => { setRenameId(d.id); setNewTitle(d.title); setNewDescription(d.description); }}><I as={Pencil} size={16} /></Btn>}
                {uploadAllowed && <Btn variant="ghost" size="icon" accessibilityLabel={`Remove ${d.title}`} onPress={() => setRemoveId(d.id)}><I as={Trash2} size={16} /></Btn>}
              </V>
              {uploadAllowed && renameId === d.id && (
                <V cls="mt-3 space-y-2 border-t border-border pt-3">
                  <T cls="text-sm">New name</T>
                  <Field value={newTitle} maxLength={160} onChangeText={setNewTitle} cls={field} />
                  <T cls="text-sm">Description</T>
                  <Field multiline value={newDescription} maxLength={500} onChangeText={setNewDescription} placeholder="What this PDF covers" cls="min-h-20 w-full rounded-xl border border-border bg-background px-3 py-2 text-base" />
                  <V cls="flex-row gap-2">
                    <Btn variant="outline" cls="flex-1" onPress={() => setRenameId("")}>Cancel</Btn>
                    <Btn cls="flex-1" disabled={busy} onPress={async () => {
                      const t = newTitle.trim();
                      if (!t || t.length > 160) { setStatus("Name must be 1 to 160 characters."); return; }
                      if (newDescription.length > 500) { setStatus("Description must be 500 characters or fewer."); return; }
                      setBusy(true);
                      try { await onRename(d, t, newDescription.trim()); setRenameId(""); setStatus("PDF details saved."); }
                      catch (err) { setStatus(err instanceof Error ? err.message : "Unable to save PDF details."); }
                      finally { setBusy(false); }
                    }}>Save</Btn>
                  </V>
                </V>
              )}
              {removeId === d.id && (
                <V cls="mt-3 space-y-2 border-t border-border pt-3">
                  <T cls="text-sm">Remove this PDF from Library?</T>
                  <V cls="flex-row gap-2">
                    <Btn variant="outline" cls="flex-1" onPress={() => setRemoveId("")}>Cancel</Btn>
                    <Btn cls="flex-1" disabled={busy} onPress={async () => { setBusy(true); try { await onRemove(d); setRemoveId(""); } catch (e) { setStatus(e instanceof Error ? e.message : "Unable to remove PDF."); } finally { setBusy(false); } }}>Remove</Btn>
                  </V>
                </V>
              )}
            </V>
          ))}
        </V>
      )}
      <ClinicHomeButton onHome={onHome} />
    </V>
  );
}

/** Web `LibraryUploadPanel` (Administration). */
export function LibraryUploadPanel({ onUpload, preview = false }: { onUpload: (file: PickedPdf) => Promise<void>; preview?: boolean }) {
  const [queue, setQueue] = useState<PickedPdf[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  async function choose() {
    const result = await DocumentPicker.getDocumentAsync({ multiple: true, type: "application/pdf", copyToCacheDirectory: true });
    if (result.canceled) return;
    const valid: PickedPdf[] = []; const errors: string[] = [];
    for (const asset of result.assets) {
      const file = { uri: asset.uri, name: asset.name, size: asset.size ?? 0, type: asset.mimeType ?? "application/pdf" };
      const error = validateLibraryPdf(file);
      if (error) errors.push(`${file.name}: ${error}`); else valid.push(file);
    }
    setQueue((q) => [...q, ...valid]); setStatus(errors.join(" "));
  }
  async function upload() {
    setBusy(true); const failed: PickedPdf[] = [];
    for (const file of queue) { try { await onUpload(file); } catch (e) { failed.push(file); setStatus(e instanceof Error ? e.message : "Upload failed."); } }
    setQueue(failed); if (!failed.length) setStatus("Added to the client Library."); setBusy(false);
  }
  return (
    <V cls="mb-5 space-y-3 rounded-2xl border border-border bg-card p-5">
      <T cls="font-heading font-semibold">Upload Library PDFs</T>
      <T cls="text-xs text-muted-foreground">{preview ? "Preview PDFs and saved details stay in this browser only, not the client Library." : "Uploaded PDFs appear in the client Library."}</T>
      <Btn variant="outline" cls="min-h-12 w-full rounded-full" disabled={busy} onPress={() => void choose()}><I as={Upload} size={16} /> Choose PDFs</Btn>
      {queue.length > 0 && <>
        <V cls="space-y-2">{queue.map((f, i) => <T key={`${f.name}-${i}`} cls="text-sm">{f.name}</T>)}</V>
        <Btn cls="min-h-12 w-full rounded-full" onPress={() => void upload()} disabled={busy}><I as={busy ? LoaderCircle : Upload} size={16} />{busy ? "Uploading" : "Upload to Library"}</Btn>
      </>}
      {status ? <T cls="text-sm">{status}</T> : null}
    </V>
  );
}
