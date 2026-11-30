import { ClientListFilters } from "@/components/ClientListFilters";
import { matchesClientSearch } from "@/lib/client-list-filters";
import { ClinicHabitRow } from "@/components/ClinicHabitRow";
import { useState, type Dispatch, type SetStateAction } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageLogoRow } from "@/components/BrandLogo";
import { ResultImport } from "@/components/ResultImport";
import { ProductEditor } from "@/components/ProductEditor";
import { AddClinicHabit } from "@/components/AddClinicHabit";
import { CareHubView } from "@/components/CareHubView";
import { toggleHabit, type CareHubData } from "@/lib/care-hub";

/** Fictional, local-only care hub data. Nothing here reads or writes client records. */
export const CARE_HUB_PREVIEW_DEMO: CareHubData = {
  selfId: "preview-client",
  plan: { id: "p", version: 2, title: "Energy and iron reset", summary: "Focus on iron-rich meals, steady morning routines and gentle movement for the next eight weeks.", goals: ["Include an iron-rich meal", "Keep a regular bedtime", "Walk for 30 minutes"], published_at: "2026-11-20" },
  supplements: [
    { id: "s1", name: "Personalised Precision Pod", dose: "1 pod", timing: "With food", notes: "", instructions: "Take one pod with food each day.", ingredients: `Iron bisglycinate | 24 mg | A gentle, well-absorbed form of iron that rebuilds low iron stores and supports energy.
Vitamin C | 200 mg | Helps your body absorb iron and supports immune health.
Vitamin B12 | 500 µg | Supports energy, mood, concentration and healthy nerves.
Calcium folinate | 400 µg | An active form of folate that supports energy and healthy cell renewal.` },
    { id: "s4", name: "Personalised powder", dose: "1 scoop", timing: "After dinner or before bed", notes: "", instructions: "Mix one scoop into water after dinner or before bed.", ingredients: `Magnesium glycinate | 300 mg | Supports sleep, muscle relaxation and steady energy.\nL-glutamine | 3 g | Supports the repair of your gut lining.\nVitamin D3 | 1000 IU | Supports immune balance, mood and bone health.` },
  ],
  takenToday: ["s1"],
  habitsToday: [0],
  dosesLast7: 15,
  results: [
    { id: "r0", test_name: "Ferritin", value: "12", unit: "µg/L", reference_range: "30 to 200", flag: "low", taken_on: "2026-08-12", practitioner_note: "" },
    { id: "r1", test_name: "Ferritin", value: "18", unit: "µg/L", reference_range: "30 to 200", flag: "low", taken_on: "2026-11-12", practitioner_note: "Iron stores are low, which can explain tiredness. Your Precision Pod covers this and we'll retest in 12 weeks." },
    { id: "r2", test_name: "Vitamin D", value: "72", unit: "nmol/L", reference_range: "50 to 150", flag: "normal", taken_on: "2026-11-12", practitioner_note: "In range. Keep taking your Precision Pod through winter." },
    { id: "r3", test_name: "TSH", value: "4.6", unit: "mIU/L", reference_range: "0.5 to 4.0", flag: "high", taken_on: "2026-11-12", practitioner_note: "Slightly high. We'll add a full thyroid panel to your next test." },
    { id: "r4", test_name: "Vitamin B12", value: "310", unit: "pmol/L", reference_range: "150 to 700", flag: "normal", taken_on: "2026-11-12", practitioner_note: "" },
  ],
  appointments: [{ id: "a1", preferred_time: "Tuesday 10am", reason: "Review results", status: "confirmed", practitioner_note: "See you on Zoom", created_at: "2026-11-21" }],
  messages: [
    { id: "m1", sender_id: "practitioner", body: "Your new plan is ready. Let me know how the iron feels on your stomach.", created_at: "2026-11-20" },
    { id: "m2", sender_id: "preview-client", body: "Thanks! All good so far.", created_at: "2026-11-21" },
  ],
};

export function CareHubPreview({ data, onDataChange, onJoinChallenge, onOpenLibrary, onOpenDailyData, managementOnly = false, onManagementBack }: { data: CareHubData; onDataChange: Dispatch<SetStateAction<CareHubData>>; onJoinChallenge?: (() => void) | undefined; onOpenLibrary?: (() => void) | undefined; onOpenDailyData?: (() => void) | undefined; managementOnly?: boolean; onManagementBack?: () => void }) {
  const [clientQuery, setClientQuery] = useState("");
  const clientMatches = matchesClientSearch(clientQuery, "Suzzi Hartery");
  const [editing, setEditing] = useState("s1");
  const product = data.supplements.find((s) => s.id === editing);
  if (managementOnly) return <div className="space-y-5 p-6"><PageLogoRow><div><Button variant="ghost" size="sm" onClick={onManagementBack}>← Administration</Button><h1 className="mt-2 font-display italic">Client script details</h1></div></PageLogoRow><ClientListFilters query={clientQuery} onQuery={setClientQuery} /><label className="block space-y-2 text-sm font-semibold"><span>Client</span><select aria-label="Client" value={clientMatches ? data.selfId : ""} onChange={() => undefined} className="min-h-11 w-full rounded-lg border border-border bg-card px-3 text-base"><option value="">Choose a client</option>{clientMatches && <option value={data.selfId}>Suzzi Hartery</option>}</select></label>{!clientMatches && <p role="status" className="text-sm text-muted-foreground">No clients match your search.</p>}<p className="text-sm text-muted-foreground">Script for Suzzi Hartery</p>{data.customHabits?.map((habit) => <ClinicHabitRow key={habit.id} habit={habit} onEdit={(t) => ((id, title) => onDataChange((d) => ({ ...d, customHabits: d.customHabits?.map((h) => h.id === id ? { ...h, title } : h) ?? [] })))(habit.id, t)} onDelete={() => ((id) => onDataChange((d) => ({ ...d, customHabits: d.customHabits?.filter((h) => h.id !== id) ?? [] })))(habit.id)} />)}<AddClinicHabit onAdd={(title) => onDataChange((d) => ({ ...d, customHabits: [...(d.customHabits ?? []), { id: crypto.randomUUID(), title, done: false }] }))} /><select aria-label="Edit product" value={editing} onChange={(e) => setEditing(e.target.value)} className="min-h-11 w-full rounded-lg border border-border bg-card px-3 text-base">{data.supplements.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>{product && <ProductEditor key={product.id} product={product} onSave={async (fields) => { onDataChange((d) => ({ ...d, supplements: d.supplements.map((s) => s.id === editing ? { ...s, ...fields } : s) })); toast.success("Preview product updated"); }} />}<ResultImport onApply={async (rows) => { onDataChange((d) => ({ ...d, results: [...rows.map((r, i) => ({ ...r, id: `preview-${Date.now()}-${i}` })), ...d.results] })); toast.success("Preview results applied locally"); }} /></div>;
  return <CareHubView data={data} displayName="Suzzi Hartery" {...(onJoinChallenge ? { onJoinChallenge } : {})} {...(onOpenLibrary ? { onOpenLibrary } : {})} {...(onOpenDailyData ? { onOpenDailyData } : {})}
    onToggleDose={(id, taken) => onDataChange((d) => ({ ...d, takenToday: taken ? [...d.takenToday, id] : d.takenToday.filter((x) => x !== id), dosesLast7: d.dosesLast7 + (taken ? 1 : -1) }))}
    onRequestAppointment={(preferred_time, reason) => { onDataChange((d) => ({ ...d, appointments: [{ id: String(Date.now()), preferred_time, reason, status: "requested", practitioner_note: "", created_at: "" }, ...d.appointments] })); toast.message("Preview mode, request not saved."); }}
    onAddHabit={(title) => onDataChange((d) => ({ ...d, customHabits: [...(d.customHabits ?? []), { id: crypto.randomUUID(), title, done: false }] }))}
    onEditHabit={(id, title) => onDataChange((d) => ({ ...d, customHabits: d.customHabits?.map((h) => h.id === id ? { ...h, title } : h) ?? [] }))}
    onDeleteHabit={(id) => onDataChange((d) => ({ ...d, customHabits: d.customHabits?.filter((h) => h.id !== id) ?? [] }))}
    onToggleCustomHabit={(id, done) => onDataChange((d) => ({ ...d, customHabits: d.customHabits?.map((h) => h.id === id ? { ...h, done } : h) ?? [] }))}
    onToggleHabit={(i, done) => onDataChange((d) => ({ ...d, habitsToday: toggleHabit(d.habitsToday, i, done) }))}
  />;
}
