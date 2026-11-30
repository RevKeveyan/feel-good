import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { addClinicHabit, updateClinicHabit, deleteClinicHabit } from "@/lib/clinic-custom-habits.functions";
import { toast } from "sonner";
import { CareHubView } from "@/components/CareHubView";
import { supabase } from "@/integrations/supabase/client";
import { requireAreaApproval } from "@/lib/area-access.guard";
import { localDate, type CareHubData, type CareResult } from "@/lib/care-hub";

export const Route = createFileRoute("/_authenticated/clinic_/care")({
  beforeLoad: () => requireAreaApproval("clinic"),
  head: () => ({ meta: [{ title: "Feel Good Hub, The Feel Good Society" }, { name: "description", content: "Your treatment plan, supplements, results, appointments and messages." }, { property: "og:title", content: "Feel Good Hub, The Feel Good Society" }, { property: "og:description", content: "Your treatment plan, daily habits, products and latest results." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: CareHubPage,
});

async function loadCareHub(): Promise<CareHubData | null> {
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return null;
  const today = localDate();
  const weekAgo = localDate(new Date(Date.now() - 6 * 86400000));
  const { data: plan } = await supabase.from("treatment_plans").select("id, version, title, summary, goals, published_at").eq("client_id", uid).eq("status", "published").order("version", { ascending: false }).limit(1).maybeSingle();
  const [sup, doses, results, appts, habits, custom, customTicks] = await Promise.all([
    plan ? supabase.from("plan_supplements").select("id, name, dose, timing, notes, instructions, ingredients").eq("plan_id", plan.id).order("sort_order") : Promise.resolve({ data: [] }),
    supabase.from("supplement_doses").select("supplement_id, taken_on").eq("client_id", uid).gte("taken_on", weekAgo),
    supabase.from("lab_results").select("id, test_name, value, unit, reference_range, flag, taken_on, practitioner_note").eq("client_id", uid).order("taken_on", { ascending: false }),
    supabase.from("appointment_requests").select("id, preferred_time, reason, status, practitioner_note, created_at").eq("client_id", uid).order("created_at", { ascending: false }),
    supabase.from("plan_habit_completions").select("habit_index, plan_id").eq("client_id", uid).eq("completed_on", today),
    supabase.from("clinic_custom_habits").select("id, title").eq("client_id", uid).order("created_at"),
    supabase.from("clinic_custom_habit_completions").select("habit_id").eq("client_id", uid).eq("completed_on", today),
  ]);
  const supplements = sup.data ?? [];
  const ids = new Set(supplements.map((s) => s.id));
  const planDoses = (doses.data ?? []).filter((d) => ids.has(d.supplement_id));
  return {
    plan: plan ?? null, supplements,
    customHabits: (custom.data ?? []).map((h) => ({ ...h, done: (customTicks.data ?? []).some((t) => t.habit_id === h.id) })),
    takenToday: planDoses.filter((d) => d.taken_on === today).map((d) => d.supplement_id),
    dosesLast7: planDoses.length,
    habitsToday: (habits.data ?? []).filter((h) => h.plan_id === plan?.id).map((h) => h.habit_index),
    results: (results.data ?? []) as CareResult[], appointments: appts.data ?? [], messages: [], selfId: uid,
  };
}

function CareHubPage() {
  const addHabit = useServerFn(addClinicHabit);
  const editHabit = useServerFn(updateClinicHabit);
  const removeHabit = useServerFn(deleteClinicHabit);
  const [displayName, setDisplayName] = useState("");
  const [data, setData] = useState<CareHubData | null>(null);
  const refresh = useCallback(() => { void loadCareHub().then(setData); }, []);
  useEffect(refresh, [refresh]);
  useEffect(() => { void (async () => { const { data: auth } = await supabase.auth.getUser(); if (!auth.user) return; const { data: profile } = await supabase.from("profiles").select("display_name").eq("id", auth.user.id).maybeSingle(); setDisplayName(profile?.display_name ?? ""); })(); }, []);
  if (!data) return <div className="p-6 text-sm text-muted-foreground">Loading your Feel Good Hub…</div>;
  const fail = (e: { message: string } | null) => { if (e) { toast.error("That didn't save. Please try again."); return true; } return false; };
  return (
    <div className="min-h-screen bg-background"><div className="mx-auto max-w-md">
      <CareHubView
        data={data}
        displayName={displayName}
        onAddHabit={async (title) => { await addHabit({ data: { clientId: data.selfId, title } }); refresh(); }}
        onEditHabit={async (id, title) => { await editHabit({ data: { id, clientId: data.selfId, title } }); refresh(); }}
        onDeleteHabit={async (id) => { await removeHabit({ data: { id, clientId: data.selfId } }); refresh(); }}
        onToggleCustomHabit={async (id, done) => {
          const result = done ? await supabase.from("clinic_custom_habit_completions").insert({ client_id: data.selfId, habit_id: id, completed_on: localDate() }) : await supabase.from("clinic_custom_habit_completions").delete().eq("habit_id", id).eq("client_id", data.selfId).eq("completed_on", localDate());
          if (!fail(result.error)) refresh();
        }}
        onToggleDose={async (id, taken) => {
          const today = localDate();
          const { error } = taken
            ? await supabase.from("supplement_doses").insert({ client_id: data.selfId, supplement_id: id, taken_on: today })
            : await supabase.from("supplement_doses").delete().eq("supplement_id", id).eq("taken_on", today);
          if (!fail(error)) refresh();
        }}
        onRequestAppointment={async (preferred_time, reason) => {
          const { error } = await supabase.from("appointment_requests").insert({ client_id: data.selfId, preferred_time, reason });
          if (!fail(error)) { toast.success("Appointment requested"); refresh(); }
        }}
        onToggleHabit={async (habit_index, done) => {
          if (!data.plan) return;
          const { error } = done
            ? await supabase.from("plan_habit_completions").insert({ client_id: data.selfId, plan_id: data.plan.id, habit_index, completed_on: localDate() })
            : await supabase.from("plan_habit_completions").delete().eq("client_id", data.selfId).eq("plan_id", data.plan.id).eq("habit_index", habit_index).eq("completed_on", localDate());
          if (!fail(error)) refresh();
        }}
      />
    </div></div>
  );
}
