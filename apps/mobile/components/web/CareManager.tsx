import { useState } from "react";
import * as DocumentPicker from "expo-document-picker";
import { Btn, Checkbox, Field, I, Select, T, V } from "@/components/tw";
import { DateInput } from "@/components/web/common";
import { ChevronDown, FileText, Plus, Trash2 } from "@/components/ui/icons";
import type { CareSupplement } from "@/lib/clinic/care-hub";
import { importedResultSchema, parseResultLines, type ImportedResult } from "@/lib/clinic/result-import";

export type ProductFields = Omit<CareSupplement, "id">;
export const emptyProduct: ProductFields = { name: "", dose: "", timing: "", notes: "", instructions: "", ingredients: "" };
const productField = "min-h-11 w-full rounded-lg border border-border bg-background px-3 py-2 text-base";

/** Web `components/ProductEditor.tsx`. */
export function ProductEditor({ product, onSave, onCancel }: { product: ProductFields; onSave: (product: ProductFields) => Promise<void>; onCancel?: () => void }) {
  const [draft, setDraft] = useState(product);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <V cls="space-y-3">
      <V><T cls="text-xs">Pod or powder name</T><Field accessibilityLabel="Product name" maxLength={160} value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} cls={productField} /></V>
      <V cls="grid grid-cols-2 gap-2">
        <V><T cls="text-xs">Dose</T><Field accessibilityLabel="Product dose" maxLength={160} value={draft.dose} onChangeText={(dose) => setDraft({ ...draft, dose })} cls={productField} /></V>
        <V><T cls="text-xs">Timing</T><Field accessibilityLabel="Product timing" maxLength={160} value={draft.timing} onChangeText={(timing) => setDraft({ ...draft, timing })} cls={productField} /></V>
      </V>
      <V><T cls="text-xs">How to take it</T><Field multiline accessibilityLabel="Product instructions" maxLength={4000} value={draft.instructions} onChangeText={(instructions) => setDraft({ ...draft, instructions })} cls={`${productField} min-h-24`} /></V>
      <V><T cls="text-xs">What's inside (one per line: Name | Amount | What it does)</T><Field multiline accessibilityLabel="What's inside" maxLength={4000} value={draft.ingredients} onChangeText={(ingredients) => setDraft({ ...draft, ingredients })} cls={`${productField} min-h-24`} /></V>
      <V><T cls="text-xs">Practitioner note</T><Field multiline accessibilityLabel="Product note" maxLength={4000} value={draft.notes} onChangeText={(notes) => setDraft({ ...draft, notes })} cls={`${productField} min-h-20`} /></V>
      {error ? <T cls="text-sm text-destructive">{error}</T> : null}
      <Btn disabled={busy || !draft.name.trim()} cls="w-full rounded-full" onPress={async () => { setBusy(true); setError(""); try { await onSave({ ...draft, name: draft.name.trim() }); } catch (err) { setError(err instanceof Error ? err.message : "Details could not be saved."); } finally { setBusy(false); } }}>{busy ? "Saving…" : "Save product details"}</Btn>
      {onCancel && <Btn variant="ghost" cls="w-full" onPress={onCancel}>Cancel</Btn>}
    </V>
  );
}

const FLAG_OPTIONS = [{ value: "low", label: "Low" }, { value: "normal", label: "Normal" }, { value: "high", label: "High" }];
const importField = "min-h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-base";

/** Web `components/ResultImport.tsx`. */
export function ResultImport({ onApply }: { onApply: (rows: ImportedResult[]) => Promise<void> }) {
  const [text, setText] = useState("");
  const [date, setDate] = useState("");
  const [rows, setRows] = useState<ImportedResult[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState(false);
  const [filename, setFilename] = useState("");
  const [showText, setShowText] = useState(false);
  const update = (i: number, key: keyof ImportedResult, value: string) => { setRows((previous) => previous.map((r, n) => n === i ? { ...r, [key]: value } : r)); setChecked(false); };
  return (
    <V cls="space-y-3 border-t border-border pt-5">
      <T cls="font-heading font-semibold">Import report results</T>
      <V><T cls="text-sm">Report test date</T><DateInput accessibilityLabel="Report test date" value={date} onChange={(value) => { setDate(value); setRows((prev) => prev.map((r) => ({ ...r, taken_on: value }))); setChecked(false); }} cls="mt-1 min-h-11 rounded-lg border-border bg-background" /></V>
      <Btn variant="outline" cls="w-full rounded-full" disabled={busy} onPress={async () => {
        const picked = await DocumentPicker.getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: true });
        if (picked.canceled || !picked.assets[0]) return;
        setFilename(picked.assets[0].name);
        setShowText(true);
        setError("Phones can't read text from a PDF here. Copy the report text into Report text below, then prepare results for review.");
      }}><I as={FileText} size={16} />{busy ? "Reading report…" : "Read PDF document"}</Btn>
      {filename ? <T cls="text-xs text-muted-foreground">{filename}</T> : null}
      <V>
        <V cls="flex-row min-h-11 items-center justify-between" onPress={() => setShowText((v) => !v)}><T cls="text-sm">Report text</T><I as={ChevronDown} cls="size-4 text-muted-foreground" /></V>
        {showText && <Field multiline accessibilityLabel="Report text" value={text} onChangeText={(value) => { setText(value); setChecked(false); }} cls={`${importField} min-h-40`} maxLength={100000} />}
      </V>
      <Btn variant="outline" cls="w-full rounded-full" disabled={!text.trim() || !date || busy} onPress={() => { const parsed = parseResultLines(text, date); setRows(parsed); setChecked(false); setError(parsed.length ? "" : "No complete result rows found. Add rows below and check them against the report."); }}>Prepare results for review</Btn>
      {rows.map((r, i) => (
        <V key={i} cls="space-y-2 border-t border-border pt-3">
          <V cls="flex-row items-center justify-between"><T cls="text-sm font-semibold">Result {i + 1}</T><Btn variant="ghost" size="icon" accessibilityLabel={`Remove result ${i + 1}`} onPress={() => { setRows((prev) => prev.filter((_, n) => n !== i)); setChecked(false); }}><I as={Trash2} size={16} /></Btn></V>
          <V><T cls="text-xs">Test name</T><Field cls={importField} value={r.test_name} onChangeText={(v) => update(i, "test_name", v)} maxLength={160} /></V>
          <V cls="grid grid-cols-2 gap-2">
            <V><T cls="text-xs">Value</T><Field cls={importField} value={r.value} onChangeText={(v) => update(i, "value", v)} maxLength={80} /></V>
            <V><T cls="text-xs">Unit</T><Field cls={importField} value={r.unit} onChangeText={(v) => update(i, "unit", v)} maxLength={60} /></V>
          </V>
          <V><T cls="text-xs">Reference range</T><Field cls={importField} value={r.reference_range} onChangeText={(v) => update(i, "reference_range", v)} maxLength={120} /></V>
          <V><T cls="text-xs">Result flag</T><Select cls={`flex-row items-center justify-between ${importField}`} value={r.flag} options={FLAG_OPTIONS} onChange={(v) => update(i, "flag", v)} accessibilityLabel={`Result flag ${i + 1}`} /></V>
          <V><T cls="text-xs">What this means</T><Field multiline cls={`${importField} min-h-20`} value={r.practitioner_note} onChangeText={(v) => update(i, "practitioner_note", v)} maxLength={4000} /></V>
        </V>
      ))}
      <Btn variant="outline" cls="w-full rounded-full" disabled={!date} onPress={() => { setRows((prev) => [...prev, { test_name: "", value: "", unit: "", reference_range: "", flag: "normal", taken_on: date, practitioner_note: "" }]); setChecked(false); }}><I as={Plus} size={16} />Add result row</Btn>
      {rows.length > 0 && <V cls="flex-row min-h-12 items-center gap-3" onPress={() => setChecked(!checked)}><Checkbox checked={checked} onChange={setChecked} /><T cls="flex-1 text-sm">I checked every result and date against the source report.</T></V>}
      {error ? <T cls="text-sm text-destructive">{error}</T> : null}
      <Btn cls="w-full rounded-full" disabled={!rows.length || !checked || busy} onPress={async () => {
        setError(""); const validated = importedResultSchema.array().safeParse(rows); if (!validated.success) { setError("Complete the test name, value and date for each result."); return; }
        setBusy(true); try { await onApply(validated.data); setRows([]); setText(""); setFilename(""); setChecked(false); } catch (err) { setError(err instanceof Error ? err.message : "Results could not be applied."); } finally { setBusy(false); }
      }}>{busy ? "Applying…" : "Apply reviewed results"}</Btn>
    </V>
  );
}
