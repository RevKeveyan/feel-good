import { useCallback, useEffect, useState } from "react";
import { router } from "expo-router";
import { Btn, Field, PageLogoRow, Select, T, V } from "@/components/tw";
import { ClinicHabitRow, AddClinicHabit } from "@/components/web/CareHubView";
import { ProductEditor, ResultImport, emptyProduct } from "@/components/web/CareManager";
import { ClientListFilters, ContactUsCard, WebPage } from "@/components/web/common";
import { supabase } from "@/lib/supabase";
import { addClinicHabit, applyReviewedResults, deleteClinicHabit, saveProductDetails, updateClinicHabit } from "@/lib/clinic/api";
import { matchesClientSearch } from "@/lib/clinic/client-list-filters";
import type { CareSupplement } from "@/lib/clinic/care-hub";
import { notify } from "@/lib/notify";

type Client = { id: string; display_name: string | null };
type Plan = { id: string; version: number; title: string; summary: string; goals: string[]; status: string };
const field = "min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-base";

/** Web `/practitioner/care` (Client script details). */
export default function CareManagerScreen() {
  const [customHabits, setCustomHabits] = useState<Array<{ id: string; title: string }>>([]);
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
    const [p, s, ap, d, custom] = await Promise.all([
      supabase.from("treatment_plans").select("id, version, title, summary, goals, status").eq("client_id", clientId).order("version", { ascending: false }),
      supabase.from("plan_supplements").select("id, plan_id, name, dose, timing, notes, instructions, ingredients").eq("client_id", clientId).order("sort_order"),
      supabase.from("appointment_requests").select("id, preferred_time, reason, status").eq("client_id", clientId).order("created_at", { ascending: false }),
      supabase.from("supplement_doses").select("id").eq("client_id", clientId).gte("taken_on", weekAgo),
      supabase.from("clinic_custom_habits").select("id, title").eq("client_id", clientId).order("created_at"),
    ]);
    setCustomHabits(custom.data ?? []);
    setPlans(p.data ?? []); setSups(s.data ?? []); setAppts(ap.data ?? []); setAdherence(d.data?.length ?? 0);
  }, [clientId]);
  useEffect(() => { void load(); }, [load]);

  const ok = (error: { message: string } | null, msg: string) => { if (error) { notify.error("That didn't save. Check you are assigned to this client."); return false; } notify.success(msg); void load(); return true; };
  const latest = plans[0];
  const latestSups = sups.filter((s) => s.plan_id === latest?.id);
  const matchingClients = clients.filter((client) => matchesClientSearch(clientQuery, client.display_name));
  const selectedClient = clients.find((client) => client.id === clientId);

  return (
    <WebPage>
      <V cls="space-y-5 p-6">
        <PageLogoRow>
          <V onPress={() => router.push("/(app)/practitioner")}><T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">← Review queue</T></V>
          <T h cls="mt-2 font-display text-2xl italic tracking-tight">Client script details</T>
        </PageLogoRow>
        <ClientListFilters query={clientQuery} onQuery={setClientQuery} />
        <V cls="space-y-2">
          <T cls="text-sm font-semibold">Client</T>
          <Select cls={`flex-row items-center justify-between ${field}`} accessibilityLabel="Client" placeholder="Choose a client"
            value={matchingClients.some((client) => client.id === clientId) ? clientId : ""}
            options={[{ value: "", label: "Choose a client" }, ...matchingClients.map((c) => ({ value: c.id, label: c.display_name || "Unnamed client" }))]}
            onChange={setClientId} />
        </V>
        {matchingClients.length === 0 && <T cls="text-sm text-muted-foreground">No clients match your search.</T>}
        {selectedClient && <T cls="text-sm font-semibold">Script for {selectedClient.display_name || "Unnamed client"}</T>}
        {clientId ? <>
          <V cls="space-y-2 rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
            <T cls="font-heading font-semibold">Treatment plan</T>
            {customHabits.map((habit) => <ClinicHabitRow key={habit.id} habit={habit} onEdit={async (title) => { await updateClinicHabit({ id: habit.id, clientId, title }); await load(); }} onDelete={async () => { await deleteClinicHabit({ id: habit.id, clientId }); await load(); }} />)}
            <AddClinicHabit onAdd={async (title) => { await addClinicHabit({ clientId, title }); await load(); }} />
            <T cls="text-xs text-muted-foreground">{latest ? `Latest: version ${latest.version}, ${latest.status}` : "No plan yet."}</T>
            <Field accessibilityLabel="Plan title" cls={field} value={draft.title} onChangeText={(title) => setDraft({ ...draft, title })} />
            <Field multiline accessibilityLabel="Plan summary" placeholder="Summary" cls={`${field} min-h-24`} value={draft.summary} onChangeText={(summary) => setDraft({ ...draft, summary })} />
            <Field multiline accessibilityLabel="Goals" placeholder="Daily habits, one per line" cls={`${field} min-h-20`} value={draft.goals} onChangeText={(goals) => setDraft({ ...draft, goals })} />
            <Btn cls="min-h-11 w-full rounded-full" onPress={async () => {
              const { error } = await supabase.from("treatment_plans").insert({ client_id: clientId, version: (latest?.version ?? 0) + 1, title: draft.title || "Treatment plan", summary: draft.summary, goals: draft.goals.split("\n").map((g) => g.trim()).filter(Boolean) });
              ok(error, "New draft version saved");
            }}>Save as new draft version</Btn>
            {latest && latest.status === "draft" && <Btn variant="outline" cls="min-h-11 w-full rounded-full" onPress={async () => {
              await supabase.from("treatment_plans").update({ status: "archived" }).eq("client_id", clientId).eq("status", "published");
              const { error } = await supabase.from("treatment_plans").update({ status: "published", published_at: new Date().toISOString() }).eq("id", latest.id);
              ok(error, "Plan published to client");
            }}>Publish version {latest.version} to client</Btn>}
          </V>
          {latest && (
            <V cls="space-y-2 rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
              <T cls="font-heading font-semibold">Pods and powders in version {latest.version}</T>
              <T cls="text-xs text-muted-foreground">{adherence} doses ticked in the last 7 days</T>
              {latestSups.map((s) => (
                <V key={s.id} cls="border-t border-border py-3">
                  {editing === s.id
                    ? <ProductEditor key={s.id} product={s} onCancel={() => setEditing(null)} onSave={async (product) => { await saveProductDetails({ id: s.id, clientId, planId: latest.id, product }); setEditing(null); await load(); notify.success("Product details saved"); }} />
                    : <V cls="flex-row items-center justify-between gap-2"><T cls="min-w-0 flex-1 text-sm">{s.name}</T><Btn variant="outline" size="sm" onPress={() => setEditing(s.id)}>Edit details</Btn></V>}
                </V>
              ))}
              <T cls="pt-3 text-sm font-semibold">Add pod or powder</T>
              <ProductEditor key={`${clientId}-${latest.id}`} product={emptyProduct} onSave={async (product) => { await saveProductDetails({ clientId, planId: latest.id, product }); await load(); notify.success("Product added"); }} />
            </V>
          )}
          <V cls="space-y-2 rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
            <ResultImport key={clientId} onApply={async (rows) => { await applyReviewedResults({ clientId, reviewed: true, rows }); notify.success("Reviewed results applied"); await load(); }} />
            <T cls="font-heading font-semibold">Add result manually</T>
            <Field accessibilityLabel="Test name" placeholder="Test, for example Ferritin" cls={field} value={res.test_name} onChangeText={(test_name) => setRes({ ...res, test_name })} />
            <V cls="grid grid-cols-2 gap-2">
              <Field accessibilityLabel="Value" placeholder="Value" cls={field} value={res.value} onChangeText={(value) => setRes({ ...res, value })} />
              <Field accessibilityLabel="Unit" placeholder="Unit" cls={field} value={res.unit} onChangeText={(unit) => setRes({ ...res, unit })} />
            </V>
            <V cls="grid grid-cols-2 gap-2">
              <Field accessibilityLabel="Reference range" placeholder="Range" cls={field} value={res.reference_range} onChangeText={(reference_range) => setRes({ ...res, reference_range })} />
              <Select cls={`flex-row items-center justify-between ${field}`} accessibilityLabel="Flag" value={res.flag} options={[{ value: "low", label: "Low" }, { value: "normal", label: "Normal" }, { value: "high", label: "High" }]} onChange={(flag) => setRes({ ...res, flag })} />
            </V>
            <Field multiline accessibilityLabel="Note for client" placeholder="Note for the client about this result" cls={`${field} min-h-20`} value={res.practitioner_note} onChangeText={(practitioner_note) => setRes({ ...res, practitioner_note })} />
            <Btn cls="min-h-11 w-full rounded-full" disabled={!res.test_name.trim() || !res.value.trim()} onPress={async () => {
              const { error } = await supabase.from("lab_results").insert({ client_id: clientId, ...res });
              if (ok(error, "Result added")) setRes({ test_name: "", value: "", unit: "", reference_range: "", flag: "normal", practitioner_note: "" });
            }}>Add result</Btn>
          </V>
          <V cls="space-y-2 rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
            <T cls="font-heading font-semibold">Appointment requests</T>
            {appts.length === 0 && <T cls="text-xs text-muted-foreground">None yet.</T>}
            {appts.map((a) => (
              <V key={a.id} cls="rounded-2xl bg-background p-3 ring-1 ring-foreground/10">
                <T cls="text-sm font-semibold">{a.preferred_time}</T>
                <T cls="text-xs text-muted-foreground">{a.reason} · {a.status}</T>
                {a.status === "requested" && (
                  <V cls="mt-2 grid grid-cols-2 gap-2">
                    <Btn size="sm" cls="min-h-10 rounded-full" onPress={async () => ok((await supabase.from("appointment_requests").update({ status: "confirmed" }).eq("id", a.id)).error, "Confirmed")}>Confirm</Btn>
                    <Btn size="sm" variant="outline" cls="min-h-10 rounded-full" onPress={async () => ok((await supabase.from("appointment_requests").update({ status: "declined" }).eq("id", a.id)).error, "Declined")}>Decline</Btn>
                  </V>
                )}
              </V>
            ))}
          </V>
          <ContactUsCard cls="pt-2" />
        </> : null}
      </V>
    </WebPage>
  );
}
