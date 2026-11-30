import { useState } from "react";
import { FileText, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { importedResultSchema, parseResultLines, type ImportedResult } from "@/lib/result-import";
import { readResultPdf } from "@/lib/read-result-pdf";

const field = "min-h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-base";
export function ResultImport({ onApply }: { onApply: (rows: ImportedResult[]) => Promise<void> }) {
  const [text, setText] = useState("");
  const [date, setDate] = useState("");
  const [rows, setRows] = useState<ImportedResult[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState(false);
  const [filename, setFilename] = useState("");
  const update = (i: number, key: keyof ImportedResult, value: string) => { setRows((previous) => previous.map((r, n) => n === i ? { ...r, [key]: value } : r)); setChecked(false); };
  return <section className="space-y-3 border-t border-border pt-5">
    <h2 className="font-heading font-semibold">Import report results</h2>
    <label className="block text-sm">Report test date<input type="date" aria-label="Report test date" value={date} onChange={(e) => { setDate(e.target.value); setRows((prev) => prev.map((r) => ({ ...r, taken_on: e.target.value }))); setChecked(false); }} className={`${field} mt-1`} /></label>
    <Button asChild variant="outline" className="w-full rounded-full" disabled={busy}><label className="cursor-pointer"><FileText />{busy ? "Reading report…" : "Read PDF document"}<input type="file" accept="application/pdf" aria-label="Results PDF" className="sr-only" disabled={busy} onChange={async (e) => {
      const file = e.target.files?.[0]; if (!file) return; setBusy(true); setError(""); setChecked(false); setRows([]);
      try { const extracted = await readResultPdf(file); setText(extracted); setFilename(file.name); if (date) setRows(parseResultLines(extracted, date)); }
      catch (err) { setError(err instanceof Error ? err.message : "Could not read that PDF."); }
      finally { setBusy(false); e.target.value = ""; }
    }} /></label></Button>
    {filename && <p className="break-words text-xs text-muted-foreground">{filename}</p>}
    <details><summary className="min-h-11 cursor-pointer text-sm">Report text</summary><textarea aria-label="Report text" value={text} onChange={(e) => { setText(e.target.value); setChecked(false); }} className={`${field} min-h-40`} maxLength={100000} /></details>
    <Button variant="outline" className="w-full rounded-full" disabled={!text.trim() || !date || busy} onClick={() => { const parsed = parseResultLines(text, date); setRows(parsed); setChecked(false); setError(parsed.length ? "" : "No complete result rows found. Add rows below and check them against the report."); }}>Prepare results for review</Button>
    {rows.map((r, i) => <div key={i} className="space-y-2 border-t border-border pt-3"><div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Result {i + 1}</h3><Button variant="ghost" size="icon" aria-label={`Remove result ${i + 1}`} onClick={() => { setRows((prev) => prev.filter((_, n) => n !== i)); setChecked(false); }}><Trash2 /></Button></div>
      <label className="block text-xs">Test name<input aria-label={`Test name ${i + 1}`} className={field} value={r.test_name} onChange={(e) => update(i, "test_name", e.target.value)} maxLength={160} /></label>
      <div className="grid grid-cols-2 gap-2"><label className="text-xs">Value<input aria-label={`Value ${i + 1}`} className={field} value={r.value} onChange={(e) => update(i, "value", e.target.value)} maxLength={80} /></label><label className="text-xs">Unit<input aria-label={`Unit ${i + 1}`} className={field} value={r.unit} onChange={(e) => update(i, "unit", e.target.value)} maxLength={60} /></label></div>
      <label className="block text-xs">Reference range<input aria-label={`Reference range ${i + 1}`} className={field} value={r.reference_range} onChange={(e) => update(i, "reference_range", e.target.value)} maxLength={120} /></label>
      <label className="block text-xs">Result flag<select aria-label={`Result flag ${i + 1}`} className={field} value={r.flag} onChange={(e) => update(i, "flag", e.target.value)}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select></label>
      <label className="block text-xs">What this means<textarea aria-label={`Interpretation ${i + 1}`} className={`${field} min-h-20`} value={r.practitioner_note} onChange={(e) => update(i, "practitioner_note", e.target.value)} maxLength={4000} /></label>
    </div>)}
    <Button variant="outline" className="w-full rounded-full" disabled={!date} onClick={() => { setRows((prev) => [...prev, { test_name: "", value: "", unit: "", reference_range: "", flag: "normal", taken_on: date, practitioner_note: "" }]); setChecked(false); }}><Plus />Add result row</Button>
    {rows.length > 0 && <label className="flex min-h-12 items-center gap-3 text-sm"><input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="size-5 accent-primary" />I checked every result and date against the source report.</label>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Button className="w-full rounded-full" disabled={!rows.length || !checked || busy} onClick={async () => {
      setError(""); const validated = importedResultSchema.array().safeParse(rows); if (!validated.success) { setError("Complete the test name, value and date for each result."); return; }
      setBusy(true); try { await onApply(validated.data); setRows([]); setText(""); setFilename(""); setChecked(false); } catch (err) { setError(err instanceof Error ? err.message : "Results could not be applied."); } finally { setBusy(false); }
    }}>{busy ? "Applying…" : "Apply reviewed results"}</Button>
  </section>;
}