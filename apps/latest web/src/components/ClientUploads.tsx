import { useRef, useState } from "react";
import { FileText, Image, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { validateClientFile } from "@/lib/client-uploads";

export type ClientUpload = { id: string; file_name: string; url?: string };
type QueueItem = { id: string; file: File; status: "ready" | "uploading" | "uploaded" | "failed"; error?: string | undefined };

export function ClientUploads({ files, onUpload, preview = false }: { files: ClientUpload[]; onUpload: (file: File) => Promise<unknown>; preview?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const pending = queue.filter((item) => item.status !== "uploaded");
  async function upload() {
    setBusy(true);
    setMessage("");
    let completed = 0;
    for (const item of pending) {
      setQueue((previous) => previous.map((row) => row.id === item.id ? { ...row, status: "uploading", error: undefined } : row));
      try {
        await onUpload(item.file);
        completed++;
        setQueue((previous) => previous.map((row) => row.id === item.id ? { ...row, status: "uploaded" } : row));
      } catch (error) {
        setQueue((previous) => previous.map((row) => row.id === item.id ? { ...row, status: "failed", error: error instanceof Error ? error.message : "Upload failed. Try again." } : row));
      }
    }
    setMessage(`${completed} of ${pending.length} files ${preview ? "added in preview" : "uploaded"}.`);
    setBusy(false);
  }
  return <section className="border-t border-border pt-6">
    <div className="flex items-center justify-between gap-3"><h2 className="font-heading text-lg font-semibold">Your documents</h2><span className="shrink-0 text-xs text-muted-foreground">{files.length} total</span></div>
    <p className="mt-2 text-xs leading-5 text-muted-foreground">PDFs or photos, up to 20 MB each. {preview ? "Sample files stay in this preview." : "Private files shared with your care team. Fictional test files only until Australian storage is ready."}</p>
    <input ref={input} type="file" multiple accept="application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif" className="sr-only" aria-label="Choose client documents" onChange={(event) => {
      const selected = Array.from(event.target.files ?? []);
      const errors: string[] = [];
      const valid: QueueItem[] = [];
      for (const file of selected) { const error = validateClientFile(file); if (error) errors.push(`${file.name}: ${error}`); else valid.push({ id: crypto.randomUUID(), file, status: "ready" }); }
      setQueue((previous) => [...previous.filter((item) => item.status !== "uploaded"), ...valid]);
      setMessage(errors.join(" "));
      event.target.value = "";
    }} />
    <Button variant="outline" disabled={busy} className="mt-4 min-h-12 w-full rounded-full" onClick={() => input.current?.click()}><Upload className="size-4" /> Choose PDFs or photos</Button>
    {queue.length > 0 && <div className="mt-4 space-y-2"><p role="status" className="text-xs font-semibold">{busy ? `Uploading ${queue.filter((item) => item.status === "uploaded").length + 1} of ${queue.length}` : `${pending.length} files ready to upload`}</p>{queue.map((item) => <div key={item.id} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"><FileText className="size-4 shrink-0 text-primary" /><div className="min-w-0 flex-1"><p className="break-words text-sm">{item.file.name}</p><p className="text-xs text-muted-foreground">{item.error ?? item.status}</p></div>{!busy && item.status !== "uploaded" && <Button variant="ghost" size="icon" aria-label={`Remove ${item.file.name}`} onClick={() => setQueue((previous) => previous.filter((row) => row.id !== item.id))}><X className="size-4" /></Button>}</div>)}</div>}
    {pending.length > 0 && <Button disabled={busy} className="mt-3 min-h-12 w-full rounded-full" onClick={() => void upload()}>{busy ? "Uploading" : `Upload ${pending.length} ${pending.length === 1 ? "file" : "files"}`}</Button>}
    {message && <p role="status" className="mt-3 text-xs leading-5">{message}</p>}
    <div className="mt-4 space-y-2">{files.map((file) => <div key={file.id} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">{file.file_name.toLowerCase().endsWith(".pdf") ? <FileText className="size-4 shrink-0 text-primary" /> : <Image className="size-4 shrink-0 text-primary" />}<span className="min-w-0 flex-1 break-words text-sm">{file.file_name}</span>{file.url && <Button asChild size="sm" variant="outline"><a href={file.url} target="_blank" rel="noopener noreferrer">View</a></Button>}</div>)}</div>
  </section>;
}