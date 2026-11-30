import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { T, V } from "@/components/tw";
import { CareHubView } from "@/components/web/CareHubView";
import { WebPage } from "@/components/web/common";
import { supabase } from "@/lib/supabase";
import { addClinicHabit, deleteClinicHabit, loadCareHub, updateClinicHabit } from "@/lib/clinic/api";
import { localDate, type CareHubData } from "@/lib/clinic/care-hub";
import { notify } from "@/lib/notify";

/** Web `/clinic/care` (Feel Good Hub). */
export default function CareHubScreen() {
  const [displayName, setDisplayName] = useState("");
  const [data, setData] = useState<CareHubData | null>(null);
  const refresh = useCallback(() => { void loadCareHub().then(setData); }, []);

  useFocusEffect(useCallback(() => {
    refresh();
    void (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data: profile } = await supabase.from("profiles").select("display_name").eq("id", auth.user.id).maybeSingle();
      setDisplayName(profile?.display_name ?? "");
    })();
  }, [refresh]));

  if (!data) return <WebPage><V cls="p-6"><T cls="text-sm text-muted-foreground">Loading your Feel Good Hub…</T></V></WebPage>;
  const fail = (e: { message: string } | null) => { if (e) { notify.error("That didn't save. Please try again."); return true; } return false; };
  return (
    <WebPage>
      <CareHubView
        data={data}
        displayName={displayName}
        onAddHabit={async (title) => { await addClinicHabit({ clientId: data.selfId, title }); refresh(); }}
        onEditHabit={async (id, title) => { await updateClinicHabit({ id, clientId: data.selfId, title }); refresh(); }}
        onDeleteHabit={async (id) => { await deleteClinicHabit({ id, clientId: data.selfId }); refresh(); }}
        onToggleCustomHabit={async (id, done) => {
          const result = done
            ? await supabase.from("clinic_custom_habit_completions").insert({ client_id: data.selfId, habit_id: id, completed_on: localDate() })
            : await supabase.from("clinic_custom_habit_completions").delete().eq("habit_id", id).eq("client_id", data.selfId).eq("completed_on", localDate());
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
          if (!fail(error)) { notify.success("Appointment requested"); refresh(); }
        }}
        onToggleHabit={async (habit_index, done) => {
          if (!data.plan) return;
          const { error } = done
            ? await supabase.from("plan_habit_completions").insert({ client_id: data.selfId, plan_id: data.plan.id, habit_index, completed_on: localDate() })
            : await supabase.from("plan_habit_completions").delete().eq("client_id", data.selfId).eq("plan_id", data.plan.id).eq("habit_index", habit_index).eq("completed_on", localDate());
          if (!fail(error)) refresh();
        }}
      />
    </WebPage>
  );
}
