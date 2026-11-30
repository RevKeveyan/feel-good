import { useState } from "react";
import { Check, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { customHabitTitle } from "@/lib/clinic-custom-habits";

type Props = {
  habit: { id: string; title: string; done?: boolean };
  onToggle?: (done: boolean) => Promise<void> | void;
  onEdit?: (title: string) => Promise<void> | void;
  onDelete?: () => Promise<void> | void;
};

export function ClinicHabitRow({ habit, onToggle, onEdit, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(habit.title);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (fn: () => Promise<void> | void) => {
    setBusy(true); setError("");
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : "That didn't save. Please try again."); } finally { setBusy(false); }
  };
  if (editing) return <form className="space-y-2 rounded-xl bg-background p-3 ring-1 ring-foreground/10" onSubmit={(e) => { e.preventDefault(); const parsed = customHabitTitle.safeParse(title); if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Enter a habit."); return; } void run(async () => { await onEdit?.(parsed.data); setEditing(false); }); }}>
    <Input aria-label="Habit name" value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} disabled={busy} className="bg-background" />
    <div className="grid grid-cols-2 gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => { setTitle(habit.title); setEditing(false); setError(""); }}>Cancel</Button><Button type="submit" disabled={busy || !title.trim()}>{busy ? "Saving" : "Save"}</Button></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </form>;
  return <div className="space-y-1">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
      {onToggle
        ? <Button variant="outline" aria-pressed={habit.done} onClick={() => onToggle(!habit.done)} className={`h-auto min-h-12 w-full min-w-0 justify-start whitespace-normal text-left ${habit.done ? "bg-primary text-primary-foreground" : "bg-background"}`}><span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-current">{habit.done && <Check />}</span><span className="min-w-0 break-words">{habit.title}</span></Button>
        : <p className="min-w-0 break-words text-sm">{habit.title}</p>}
      <div className="flex shrink-0 items-center gap-1">
        {onEdit && <Button type="button" variant="outline" size="icon" aria-label={`Edit ${habit.title}`} disabled={busy} onClick={() => { setTitle(habit.title); setEditing(true); }} className="size-8 rounded-lg text-muted-foreground hover:bg-secondary hover:text-secondary-foreground"><Pencil className="size-3.5" /></Button>}
        {onDelete && <Button type="button" variant="outline" size="icon" aria-label={`Delete ${habit.title}`} disabled={busy} onClick={() => { if (window.confirm(`Delete "${habit.title}"? Its ticks will be removed too.`)) void run(onDelete); }} className="size-8 rounded-lg text-muted-foreground hover:bg-secondary hover:text-secondary-foreground"><Trash2 className="size-3.5" /></Button>}
      </div>
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
}
