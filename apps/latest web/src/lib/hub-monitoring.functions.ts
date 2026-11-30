import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { MonitoredClient } from "@/lib/hub-monitoring";

export const getHubMonitoring = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const [admin, prac] = await Promise.all([
      sb.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
      sb.rpc("has_role", { _user_id: context.userId, _role: "practitioner" }),
    ]);
    if (!admin.data && !prac.data) throw new Error("Only administrators and practitioners can view client monitoring.");
    const since = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const plans = await sb.from("treatment_plans").select("id, client_id, goals, version").eq("status", "published").neq("client_id", context.userId).order("version", { ascending: false });
    if (plans.error) throw new Error("Unable to load treatment plans.");
    const latest = new Map<string, { id: string; goals: string[] }>();
    for (const p of plans.data) if (!latest.has(p.client_id)) latest.set(p.client_id, { id: p.id, goals: p.goals });
    const ids = [...latest.keys()]; if (!ids.length) return { clients: [] as MonitoredClient[] };
    const planIds = [...latest.values()].map((p) => p.id);
    const [profiles, supps, habits, doses, custom, customTicks] = await Promise.all([
      sb.from("profiles").select("id, display_name").in("id", ids),
      sb.from("plan_supplements").select("id, plan_id, name, sort_order").in("plan_id", planIds),
      sb.from("plan_habit_completions").select("client_id, plan_id, habit_index, completed_on").in("plan_id", planIds).gte("completed_on", since),
      sb.from("supplement_doses").select("client_id, supplement_id, taken_on").in("client_id", ids).gte("taken_on", since),
      sb.from("clinic_custom_habits").select("id, client_id, title, created_at").in("client_id", ids),
      sb.from("clinic_custom_habit_completions").select("habit_id, completed_on").in("client_id", ids).gte("completed_on", since),
    ]);
    if (profiles.error || supps.error || habits.error || doses.error || custom.error || customTicks.error) throw new Error("Unable to load client activity.");
    const clients: MonitoredClient[] = ids.map((id) => {
      const plan = latest.get(id);
      if (!plan) throw new Error("This client's plan is unavailable.");
      const planSupps = supps.data.filter((s) => s.plan_id === plan.id).sort((a, b) => a.sort_order - b.sort_order);
      const suppIndex = new Map(planSupps.map((s, i) => [s.id, i]));
      return {
        id, name: profiles.data.find((p) => p.id === id)?.display_name ?? "Client",
        habitCount: plan.goals.length, supplementCount: planSupps.length,
        habitNames: plan.goals, supplementNames: planSupps.map((s) => s.name),
        customHabits: custom.data.filter((h) => h.client_id === id).map((h) => ({ id: h.id, title: h.title, createdOn: new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" }).format(new Date(h.created_at)), completedDates: customTicks.data.filter((t) => t.habit_id === h.id).map((t) => t.completed_on) })),
        habitTicks: habits.data.filter((h) => h.client_id === id && h.plan_id === plan.id).map((h) => ({ habit_index: h.habit_index, completed_on: h.completed_on })),
        doseTicks: doses.data
          .filter((d) => d.client_id === id && suppIndex.has(d.supplement_id))
          .map((d) => ({ completed_on: d.taken_on, supplement_index: suppIndex.get(d.supplement_id) })),
      };
    });
    return { clients };
  });
