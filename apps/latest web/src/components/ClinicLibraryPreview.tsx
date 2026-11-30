import { useEffect, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClinicLibraryView, LibraryUploadPanel, type LibraryDocument } from "@/components/ClinicLibraryView";
import { readPreviewLibrary, savePreviewLibrary, removePreviewLibrary } from "@/lib/preview-library-store";

export function ClinicLibraryPreview({ onBack, administration = false }: { onBack: () => void; administration?: boolean }) {
  const [documents, setDocuments] = useState<LibraryDocument[]>([]);
  const urls = useRef(new Map<string, string>());
  const files = useRef(new Map<string, Blob>());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void readPreviewLibrary().then((records) => {
      if (!active) return;
      for (const record of records) { files.current.set(record.document.id, record.file); urls.current.set(record.document.id, URL.createObjectURL(record.file)); }
      setDocuments(records.map((record) => record.document)); setReady(true);
    }).catch((err: unknown) => { if (active) setError(err instanceof Error ? err.message : "Unable to restore preview PDFs."); });
    return () => { active = false; urls.current.forEach((url) => URL.revokeObjectURL(url)); urls.current.clear(); };
  }, []);
  if (!ready) return <p role="status" className="p-6 text-sm">{error || "Loading Library…"}</p>;
  return <>{administration && <div className="px-6 pt-4"><LibraryUploadPanel preview onUpload={async (file) => { const id = crypto.randomUUID(); const document = { id, title: file.name.replace(/\.pdf$/i, ""), file_name: file.name, description: "", storage_path: "", created_at: new Date().toISOString() }; await savePreviewLibrary({ document, file }); files.current.set(id, file); urls.current.set(id, URL.createObjectURL(file)); setDocuments((d) => [...d, document]); }} /></div>}<ClinicLibraryView preview documents={documents} isAdmin={administration} onHome={onBack} back={<Button variant="ghost" onClick={onBack}><ChevronLeft /> {administration ? "Administration" : "Feel Good Hub"}</Button>} onRename={async (doc, title, description) => { const file = files.current.get(doc.id); if (!file) throw new Error("PDF is no longer available."); await savePreviewLibrary({ document: { ...doc, title, description }, file }); setDocuments((d) => d.map((f) => f.id === doc.id ? { ...f, title, description } : f)); }} onRemove={async (doc) => { await removePreviewLibrary(doc.id); const url = urls.current.get(doc.id); if (url) URL.revokeObjectURL(url); urls.current.delete(doc.id); files.current.delete(doc.id); setDocuments((d) => d.filter((f) => f.id !== doc.id)); }} onOpen={async (doc) => { const url = urls.current.get(doc.id); if (!url) throw new Error("PDF is no longer available."); return url; }} /></>;
}