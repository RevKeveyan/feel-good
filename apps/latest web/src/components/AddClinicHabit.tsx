import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { customHabitTitle } from "@/lib/clinic-custom-habits";
export function AddClinicHabit({ onAdd }: { onAdd: (title: string) => Promise<void> | void }) {
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  return <form className="mt-4 space-y-2" onSubmit={async (event) => {
    event.preventDefault();
    const parsed = customHabitTitle.safeParse(title);
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Enter a habit."); return; }
    setSaving(true); setError("");
    try { await onAdd(parsed.data); setTitle(""); } catch (e) { setError(e instanceof Error ? e.message : "Your habit could not be saved."); } finally { setSaving(false); }
  }}>
    <label className="block space-y-2 text-xs font-semibold">Add a habit<Input value={title} maxLength={160} onChange={(event) => setTitle(event.target.value)} placeholder="For example, stretch for 10 minutes" className="bg-background" disabled={saving} /></label>
    <Button type="submit" variant="outline" className="w-full" disabled={saving || !title.trim()}><Plus />{saving ? "Saving habit" : "Add habit"}</Button>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </form>;
}
