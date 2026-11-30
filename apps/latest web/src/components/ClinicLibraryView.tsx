import { useRef, useState, type ReactNode } from "react";
import { BookOpen, LoaderCircle, Pencil, Trash2, Upload } from "lucide-react";
import { PdfThumbnail } from "@/components/PdfThumbnail";
import { Button } from "@/components/ui/button";
import { PageLogoRow } from "@/components/BrandLogo";
import { canUploadLibrary, validateLibraryPdf } from "@/lib/clinic-library";
import { ClinicHomeButton } from "@/components/ClinicHomeButton";

export type LibraryDocument = { id: string; title: string; description: string; file_name: string; storage_path: string; created_at: string };
export function ClinicLibraryView({ documents, isAdmin, back, onRemove, onOpen, onRename, onHome, preview = false }: {
  documents: LibraryDocument[]; isAdmin: boolean; back: ReactNode; preview?: boolean; onHome?: () => void;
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
  return <div className="space-y-5 p-6">
    <PageLogoRow><div>{back}<h1 className="mt-2 font-display italic">Library</h1></div></PageLogoRow>
    <div className="flex items-center justify-between gap-3"><p className="text-sm text-muted-foreground">Your health and wellbeing resources.</p></div>
    {status && <p role="status" className="break-words text-sm">{status}</p>}
    {documents.length === 0 ? <div className="py-8 text-center"><BookOpen className="mx-auto size-8 text-primary" /><p className="mt-3 text-sm text-muted-foreground">No Library PDFs yet.</p></div> : <ul className="space-y-3">{documents.map((d) => <li key={d.id} className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-start gap-3"><PdfThumbnail key={d.id} load={() => onOpen(d)} /><div className="min-w-0 flex-1"><h2 className="break-words text-sm font-semibold">{d.title}</h2>{d.description ? <p className="mt-1 whitespace-pre-line break-words text-xs text-muted-foreground">{d.description}</p> : uploadAllowed && <p className="mt-1 text-xs italic text-muted-foreground">No description yet.</p>}</div></div>
      <div className="mt-3 flex gap-2"><Button variant="outline" className="min-h-11 flex-1 rounded-full" disabled={opening === d.id} onClick={async () => {
        const pdfWindow = window.open("about:blank", "_blank");
        if (pdfWindow) pdfWindow.opener = null;
        setOpening(d.id);
        try { const url = await onOpen(d); if (pdfWindow) pdfWindow.location.replace(url); else window.location.assign(url); }
        catch (e) { pdfWindow?.close(); setStatus(e instanceof Error ? e.message : "Unable to open PDF."); }
        finally { setOpening(""); }
      }}>Open PDF</Button>{uploadAllowed && <Button variant="ghost" size="icon" aria-label={`Edit ${d.title}`} onClick={() => { setRenameId(d.id); setNewTitle(d.title); setNewDescription(d.description); }}><Pencil /></Button>}{uploadAllowed && <Button variant="ghost" size="icon" aria-label={`Remove ${d.title}`} onClick={() => setRemoveId(d.id)}><Trash2 /></Button>}</div>
      {uploadAllowed && renameId === d.id && <form className="mt-3 space-y-2 border-t border-border pt-3" onSubmit={async (e) => { e.preventDefault(); const t = newTitle.trim(); if (!t || t.length > 160) { setStatus("Name must be 1 to 160 characters."); return; } setBusy(true); try { if (newDescription.length > 500) { setStatus("Description must be 500 characters or fewer."); setBusy(false); return; } await onRename(d, t, newDescription.trim()); setRenameId(""); setStatus("PDF details saved."); } catch (err) { setStatus(err instanceof Error ? err.message : "Unable to save PDF details."); } finally { setBusy(false); } }}><label className="block text-sm" htmlFor={`rename-${d.id}`}>New name</label><input id={`rename-${d.id}`} value={newTitle} maxLength={160} onChange={(e) => setNewTitle(e.target.value)} className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-base" /><label className="block text-sm" htmlFor={`desc-${d.id}`}>Description</label><textarea id={`desc-${d.id}`} value={newDescription} maxLength={500} rows={3} onChange={(e) => setNewDescription(e.target.value)} placeholder="What this PDF covers" className="w-full rounded-xl border border-border bg-background px-3 py-2 text-base" /><div className="flex gap-2"><Button type="button" variant="outline" className="flex-1" onClick={() => setRenameId("")}>Cancel</Button><Button type="submit" className="flex-1" disabled={busy}>Save</Button></div></form>}
      {removeId === d.id && <div className="mt-3 space-y-2 border-t border-border pt-3"><p className="text-sm">Remove this PDF from Library?</p><div className="flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setRemoveId("")}>Cancel</Button><Button className="flex-1" disabled={busy} onClick={async () => { setBusy(true); try { await onRemove(d); setRemoveId(""); } catch (e) { setStatus(e instanceof Error ? e.message : "Unable to remove PDF."); } finally { setBusy(false); } }}>Remove</Button></div></div>}
    </li>)}</ul>}
    <ClinicHomeButton onHome={onHome} />
  </div>;
}
export function LibraryUploadPanel({ onUpload, preview = false }: { onUpload: (file: File) => Promise<void>; preview?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  async function upload() {
    setBusy(true); const failed: File[] = [];
    for (const file of queue) { try { await onUpload(file); } catch (e) { failed.push(file); setStatus(e instanceof Error ? e.message : "Upload failed."); } }
    setQueue(failed); if (!failed.length) setStatus("Added to the client Library."); setBusy(false);
  }
  return <section className="mb-5 space-y-3 rounded-2xl border border-border bg-card p-5">
    <h2 className="font-heading font-semibold">Upload Library PDFs</h2>
    <p className="text-xs text-muted-foreground">{preview ? "Preview PDFs and saved details stay in this browser only, not the client Library." : "Uploaded PDFs appear in the client Library."}</p>
    <input ref={input} type="file" multiple accept="application/pdf" className="sr-only" aria-label="Choose Library PDFs" disabled={busy} onChange={(e) => {
      const files = Array.from(e.target.files ?? []); const valid: File[] = []; const errors: string[] = [];
      for (const file of files) { const error = validateLibraryPdf(file); if (error) errors.push(`${file.name}: ${error}`); else valid.push(file); }
      setQueue((q) => [...q, ...valid]); setStatus(errors.join(" ")); e.target.value = "";
    }} />
    <Button variant="outline" className="min-h-12 w-full rounded-full" disabled={busy} onClick={() => input.current?.click()}><Upload /> Choose PDFs</Button>
    {queue.length > 0 && <><ul className="space-y-2 text-sm">{queue.map((f, i) => <li key={`${f.name}-${i}`} className="break-words">{f.name}</li>)}</ul><Button className="min-h-12 w-full rounded-full" onClick={() => void upload()} disabled={busy}>{busy ? <LoaderCircle className="animate-spin" /> : <Upload />}{busy ? "Uploading" : "Upload to Library"}</Button></>}
    {status && <p role="status" className="break-words text-sm">{status}</p>}
  </section>;
}
