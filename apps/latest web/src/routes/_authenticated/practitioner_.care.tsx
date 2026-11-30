import { ClinicHabitRow } from "@/components/ClinicHabitRow";
import { ClientListFilters } from "@/components/ClientListFilters";
import { matchesClientSearch } from "@/lib/client-list-filters";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { PageLogoRow } from "@/components/BrandLogo";
import { AddClinicHabit } from "@/components/AddClinicHabit";
import { addClinicHabit, updateClinicHabit, deleteClinicHabit } from "@/lib/clinic-custom-habits.functions";
import { Button } from "@/components/ui/button";
import { useServerFn } from "@tanstack/react-start";
import { ResultImport } from "@/components/ResultImport";
import { ProductEditor, emptyProduct } from "@/components/ProductEditor";
import { applyReviewedResults, saveProductDetails } from "@/lib/care-hub.functions";
import type { CareSupplement } from "@/lib/care-hub";
import { ContactUsCard } from "@/components/ContactUsCard";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/practitioner_/care")({
  head: () => ({ meta: [{ title: "Client script details, The Feel Good Society" }, { name: "description", content: "Manage client treatment habits, pods, powders and reviewed pathology results." }, { property: "og:title", content: "Client script details, The Feel Good Society" }, { property: "og:description", content: "Manage client treatment habits, products and reviewed pathology results." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: CareManager,
});

type Client = { id: string; display_name: string | null };
type Plan = { id: string; version: number; title: string; summary: string; goals: string[]; status: string };
const field = "min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-base sm:text-sm";

function CareManager() {
  const addHabit = useServerFn(addClinicHabit);
  const editHabit = useServerFn(updateClinicHabit);
  const removeHabit = useServerFn(deleteClinicHabit);
  const [customHabits, setCustomHabits] = useState<Array<{ id: string; title: string }>>([]);
  const applyResults = useServerFn(applyReviewedResults);
  const saveProduct = useServerFn(saveProductDetails);
  const [editing, setEditing] = useState<string | null>(null);

  const [clients, setClients] = useState<Client[]>([]);
  const [clientQuery, setClientQuery] = useState("");
  const [clientId, setClientId] = useState("");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [sups, setSups] = useState<(CareSupplement & { plan_id: string })[]>([]);
  const [appts, setAppts] = useState<{ id: string; preferred_time: string; reason: string; status: string }[]>([]);

  const [adherence, setAdherence] = useState(0);
  const [draft, setDraft] = useState({ title: "Treatment plan", summary: "", goals: "" });

  const [res, setRes] = useState({ test_name: "", value: "", unit: "", reference_range: "", flag: "normal", practitioner_note: "" });


  useEffect(() => { void (async () => {
    const { data: a } = await supabase.auth.getUser(); const uid = a.user?.id ?? ""; 
    const { data } = await supabase.from("profiles").select("id, display_name").neq("id", uid).order("display_name");
    setClients(data ?? []);
  })(); }, []);

  const load = useCallback(async () => {
    if (!clientId) return;
    const weekAgo = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);
    const [p, s, ap, m, d, custom] = await Promise.all([
      supabase.from("treatment_plans").select("id, version, title, summary, goals, status").eq("client_id", clientId).order("version", { ascending: false }),
      supabase.from("plan_supplements").select("id, plan_id, name, dose, timing, notes, instructions, ingredients").eq("client_id", clientId).order("sort_order"),
      supabase.from("appointment_requests").select("id, preferred_time, reason, status").eq("client_id", clientId).order("created_at", { ascending: false }),
      supabase.from("clinic_messages").select("id, sender_id, body").eq("client_id", clientId).order("created_at"),
      supabase.from("supplement_doses").select("id").eq("client_id", clientId).gte("taken_on", weekAgo),
      supabase.from("clinic_custom_habits").select("id, title").eq("client_id", clientId).order("created_at"),
    ]);
    setCustomHabits(custom.data ?? []);
    setPlans(p.data ?? []); setSups(s.data ?? []); setAppts(ap.data ?? []);  setAdherence(d.data?.length ?? 0);
  }, [clientId]);
  useEffect(() => { void load(); }, [load]);

  const ok = (error: { message: string } | null, msg: string) => { if (error) { toast.error("That didn't save. Check you are assigned to this client."); return false; } toast.success(msg); void load(); return true; };
  const latest = plans[0];
  const latestSups = sups.filter((s) => s.plan_id === latest?.id);
  const matchingClients = clients.filter((client) => matchesClientSearch(clientQuery, client.display_name));
  const selectedClient = clients.find((client) => client.id === clientId);

  return (
    <div className="min-h-screen bg-background"><div className="mx-auto max-w-md space-y-5 p-6">
      <PageLogoRow><div><Link to="/practitioner" className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">← Review queue</Link><h1 className="mt-2 font-display text-2xl italic tracking-tight">Client script details</h1></div></PageLogoRow>
      <ClientListFilters query={clientQuery} onQuery={setClientQuery} />
      <label className="block space-y-2 text-sm font-semibold"><span>Client</span>
      <select aria-label="Client" value={matchingClients.some((client) => client.id === clientId) ? clientId : ""} onChange={(e) => setClientId(e.target.value)} className={field}>
        <option value="">Choose a client</option>
        {matchingClients.map((c) => <option key={c.id} value={c.id}>{c.display_name || "Unnamed client"}</option>)}
      </select></label>
      {matchingClients.length === 0 && <p role="status" className="text-sm text-muted-foreground">No clients match your search.</p>}
      {selectedClient && <p className="text-sm font-semibold">Script for {selectedClient.display_name || "Unnamed client"}</p>}
      {clientId && <>
        <section className="space-y-2 rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
          <h2 className="font-heading font-semibold">Treatment plan</h2>
          {customHabits.map((habit) => <ClinicHabitRow key={habit.id} habit={habit} onEdit={async (title) => { await editHabit({ data: { id: habit.id, clientId, title } }); await load(); }} onDelete={async () => { await removeHabit({ data: { id: habit.id, clientId } }); await load(); }} />)}
          <AddClinicHabit onAdd={async (title) => { await addHabit({ data: { clientId, title } }); await load(); }} />
          {latest ? <p className="text-xs text-muted-foreground">Latest: version {latest.version}, {latest.status}</p> : <p className="text-xs text-muted-foreground">No plan yet.</p>}
          <input aria-label="Plan title" className={field} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <textarea aria-label="Plan summary" placeholder="Summary" className={`${field} min-h-24`} value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} />
          <textarea aria-label="Goals" placeholder="Daily habits, one per line" className={`${field} min-h-20`} value={draft.goals} onChange={(e) => setDraft({ ...draft, goals: e.target.value })} />
          <Button className="min-h-11 w-full rounded-full" onClick={async () => {
            const { error } = await supabase.from("treatment_plans").insert({ client_id: clientId, version: (latest?.version ?? 0) + 1, title: draft.title || "Treatment plan", summary: draft.summary, goals: draft.goals.split("\n").map((g) => g.trim()).filter(Boolean) });
            ok(error, "New draft version saved");
          }}>Save as new draft version</Button>
          {latest && latest.status === "draft" && <Button variant="outline" className="min-h-11 w-full rounded-full" onClick={async () => {
            await supabase.from("treatment_plans").update({ status: "archived" }).eq("client_id", clientId).eq("status", "published");
            const { error } = await supabase.from("treatment_plans").update({ status: "published", published_at: new Date().toISOString() }).eq("id", latest.id);
            ok(error, "Plan published to client");
          }}>Publish version {latest.version} to client</Button>}
        </section>
        {latest && <section className="space-y-2 rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
          <h2 className="font-heading font-semibold">Pods and powders in version {latest.version}</h2>
          <p className="text-xs text-muted-foreground">{adherence} doses ticked in the last 7 days</p>
          {latestSups.map((s) => <div key={s.id} className="border-t border-border py-3">{editing === s.id ? <ProductEditor key={s.id} product={s} onCancel={() => setEditing(null)} onSave={async (product) => { await saveProduct({ data: { id: s.id, clientId, planId: latest.id, product } }); setEditing(null); await load(); toast.success("Product details saved"); }} /> : <div className="flex items-center justify-between gap-2"><p className="min-w-0 text-sm">{s.name}</p><Button variant="outline" size="sm" onClick={() => setEditing(s.id)}>Edit details</Button></div>}</div>)}
          <h3 className="pt-3 text-sm font-semibold">Add pod or powder</h3>
          <ProductEditor key={`${clientId}-${latest.id}`} product={emptyProduct} onSave={async (product) => { await saveProduct({ data: { clientId, planId: latest.id, product } }); await load(); toast.success("Product added"); }} />

        </section>}
        <section className="space-y-2 rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
          <ResultImport key={clientId} onApply={async (rows) => { await applyResults({ data: { clientId, reviewed: true, rows } }); toast.success("Reviewed results applied"); await load(); }} />
          <h2 className="font-heading font-semibold">Add result manually</h2>
          <input aria-label="Test name" placeholder="Test, for example Ferritin" className={field} value={res.test_name} onChange={(e) => setRes({ ...res, test_name: e.target.value })} />
          <div className="grid grid-cols-2 gap-2"><input aria-label="Value" placeholder="Value" className={field} value={res.value} onChange={(e) => setRes({ ...res, value: e.target.value })} /><input aria-label="Unit" placeholder="Unit" className={field} value={res.unit} onChange={(e) => setRes({ ...res, unit: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-2"><input aria-label="Reference range" placeholder="Range" className={field} value={res.reference_range} onChange={(e) => setRes({ ...res, reference_range: e.target.value })} />
            <select aria-label="Flag" className={field} value={res.flag} onChange={(e) => setRes({ ...res, flag: e.target.value })}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select></div>
          <textarea aria-label="Note for client" placeholder="Note for the client about this result" className={`${field} min-h-20`} value={res.practitioner_note} onChange={(e) => setRes({ ...res, practitioner_note: e.target.value })} />
          <Button className="min-h-11 w-full rounded-full" disabled={!res.test_name.trim() || !res.value.trim()} onClick={async () => {
            const { error } = await supabase.from("lab_results").insert({ client_id: clientId, ...res, flag: res.flag as "low" | "normal" | "high" });
            if (ok(error, "Result added")) setRes({ test_name: "", value: "", unit: "", reference_range: "", flag: "normal", practitioner_note: "" });
          }}>Add result</Button>
        </section>
        <section className="space-y-2 rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
          <h2 className="font-heading font-semibold">Appointment requests</h2>
          {appts.length === 0 && <p className="text-xs text-muted-foreground">None yet.</p>}
          {appts.map((a) => <div key={a.id} className="rounded-2xl bg-background p-3 ring-1 ring-foreground/10"><p className="text-sm font-semibold">{a.preferred_time}</p><p className="text-xs text-muted-foreground">{a.reason} · {a.status}</p>
            {a.status === "requested" && <div className="mt-2 grid grid-cols-2 gap-2"><Button size="sm" className="min-h-10 rounded-full" onClick={async () => ok((await supabase.from("appointment_requests").update({ status: "confirmed" }).eq("id", a.id)).error, "Confirmed")}>Confirm</Button><Button size="sm" variant="outline" className="min-h-10 rounded-full" onClick={async () => ok((await supabase.from("appointment_requests").update({ status: "declined" }).eq("id", a.id)).error, "Declined")}>Decline</Button></div>}</div>)}
        </section>
        <ContactUsCard className="pt-2" />
      </>}
    </div></div>
  );
}
