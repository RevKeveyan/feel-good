import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { CareSupplement } from "@/lib/care-hub";

export type ProductFields = Omit<CareSupplement, "id">;
export const emptyProduct: ProductFields = { name: "", dose: "", timing: "", notes: "", instructions: "", ingredients: "" };
const field = "min-h-11 w-full rounded-lg border border-border bg-background px-3 py-2 text-base";
export function ProductEditor({ product, onSave, onCancel }: { product: ProductFields; onSave: (product: ProductFields) => Promise<void>; onCancel?: () => void }) {
  const [draft, setDraft] = useState(product);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pod = true;
  return <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setError(""); try { await onSave({ ...draft, name: draft.name.trim(), ingredients: pod ? draft.ingredients : "" }); } catch (err) { setError(err instanceof Error ? err.message : "Details could not be saved."); } finally { setBusy(false); } }}>
    <label className="block text-xs">Pod or powder name<input aria-label="Product name" required maxLength={160} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={field} /></label>
    <div className="grid grid-cols-2 gap-2"><label className="text-xs">Dose<input aria-label="Product dose" maxLength={160} value={draft.dose} onChange={(e) => setDraft({ ...draft, dose: e.target.value })} className={field} /></label><label className="text-xs">Timing<input aria-label="Product timing" maxLength={160} value={draft.timing} onChange={(e) => setDraft({ ...draft, timing: e.target.value })} className={field} /></label></div>
    <label className="block text-xs">How to take it<textarea aria-label="Product instructions" maxLength={4000} value={draft.instructions} onChange={(e) => setDraft({ ...draft, instructions: e.target.value })} className={`${field} min-h-24`} /></label>
    {pod && <label className="block text-xs">What's inside (one per line: Name | Amount | What it does)<textarea aria-label="What's inside" maxLength={4000} value={draft.ingredients} onChange={(e) => setDraft({ ...draft, ingredients: e.target.value })} className={`${field} min-h-24`} /></label>}
    <label className="block text-xs">Practitioner note<textarea aria-label="Product note" maxLength={4000} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} className={`${field} min-h-20`} /></label>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Button type="submit" disabled={busy || !draft.name.trim()} className="w-full rounded-full">{busy ? "Saving…" : "Save product details"}</Button>
    {onCancel && <Button type="button" variant="ghost" className="w-full" onClick={onCancel}>Cancel</Button>}
  </form>;
}