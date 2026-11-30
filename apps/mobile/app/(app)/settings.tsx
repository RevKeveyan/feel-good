import { useCallback, useState } from "react";
import { Alert } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { CHALLENGE_LENGTH, todayISO } from "@feelgood/shared";
import { T, V } from "@/components/tw";
import { SettingsView, type DeviceRow } from "@/components/web/SettingsView";
import { WebPage } from "@/components/web/common";
import { deleteAccount } from "@/lib/api";
import { signOut } from "@/lib/auth";
import { getReminderPreference, saveReminderPreference } from "@/lib/clinic/api";
import { DEFAULT_REMINDER, type ReminderPreference } from "@/lib/clinic/settings";
import { ensureNotificationPermissions, scheduleDailyReminder, scheduleTestReminderInOneMinute } from "@/lib/notifications";
import { notify } from "@/lib/notify";
import { supabase } from "@/lib/supabase";

/** No device is connected yet, so every row starts honest (same list as the web). */
const DEVICES: DeviceRow[] = [
  { name: "Oura ring", status: "none" },
  { name: "Apple Watch", status: "none" },
  { name: "Fitbit", status: "none" },
  { name: "Garmin", status: "none" },
  { name: "Whoop", status: "none" },
];

function shiftISODate(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function TestingRow({ title, body, onPress, danger }: { title: string; body?: string; onPress: () => void; danger?: boolean }) {
  return (
    <V cls={`rounded-2xl bg-background px-4 py-3 ring-1 ${danger ? "ring-primary/30" : "ring-foreground/10"}`} onPress={onPress}>
      <T cls={`text-sm font-semibold ${danger ? "text-primary" : ""}`}>{title}</T>
      {body ? <T cls="text-xs text-muted-foreground">{body}</T> : null}
    </V>
  );
}

/** Web `/settings`, followed by the mobile testing tools. */
export default function SettingsScreen() {
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(true);
  const [reminder, setReminder] = useState<ReminderPreference>(DEFAULT_REMINDER);

  useFocusEffect(useCallback(() => {
    void (async () => {
      setLoading(true);
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;
      setEmail(userData.user.email ?? "");
      const { data: profile } = await supabase.from("profiles").select("display_name").eq("id", userData.user.id).maybeSingle();
      setDisplayName(profile?.display_name ?? "Your account");
      try { setReminder(await getReminderPreference()); } catch { notify.error("Unable to load saved reminder settings."); }
      setLoading(false);
    })();
  }, []));

  async function handleSignOut() {
    await signOut();
    router.replace("/auth");
  }

  async function setChallengeStartDate(iso: string) {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    const { error } = await supabase.from("profiles").update({ challenge_start_date: iso }).eq("id", auth.user.id);
    if (error) { Alert.alert("Error", error.message || "Could not update challenge day"); return; }
    router.replace("/(app)/today");
  }

  async function testReminder() {
    if (!(await ensureNotificationPermissions())) { Alert.alert("Permission needed", "Enable notifications in system settings."); return; }
    await scheduleTestReminderInOneMinute();
    Alert.alert("Test scheduled", "A notification will fire in about 1 minute. Keep the app in background.");
  }

  function handleDeleteAccount() {
    Alert.alert("Delete account", "This permanently deletes your data. Continue?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
        try { await deleteAccount(); router.replace("/auth"); }
        catch (e) { Alert.alert("Error", e instanceof Error ? e.message : "Delete failed"); }
      } },
    ]);
  }

  if (loading) {
    return <WebPage hideSettings><V cls="flex-1 items-center justify-center py-24"><T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Loading…</T></V></WebPage>;
  }

  return (
    <WebPage hideSettings>
      <SettingsView
        devices={DEVICES}
        displayName={displayName}
        email={email}
        reminder={reminder}
        reminderNote="Your preferred time is saved to your account and used for a daily reminder on this phone."
        savedMessage="Reminder preferences saved. Your daily phone reminder is set."
        onSaveReminder={async (preference) => {
          await saveReminderPreference(preference);
          if (await ensureNotificationPermissions()) {
            const [hour, minute] = preference.reminder_time.split(":").map(Number);
            await scheduleDailyReminder(hour, minute);
          }
        }}
        onChangePassword={async (currentPassword, password) => {
          const { error } = await supabase.auth.updateUser({ password, current_password: currentPassword } as { password: string });
          if (error) throw new Error(error.message);
        }}
        deviceNote="Device connections are being set up. We'll let you know here when yours is ready to connect."
        onConnect={(name) => notify.message(`${name} isn't available to connect yet.`, { description: "We'll let you know here when device connections are ready." })}
        onSignOut={() => void handleSignOut()}
        accountExtra={<V cls="mt-3 items-center"><V cls="min-h-11 justify-center px-4" onPress={handleDeleteAccount}><T cls="text-xs font-semibold text-primary">Delete account</T></V></V>}
        testing={
          <V cls="space-y-2 rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
            <T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Testing mode</T>
            <TestingRow title="Preview all app pages" body="Every web screen with sample data, nothing is saved" onPress={() => router.push("/(app)/preview")} />
            <TestingRow title="Test reminder (1 min)" body="Fires once — use to verify notifications" onPress={() => void testReminder()} />
            <TestingRow title="Preview Day 55" body={`Sets start date so today is Day ${CHALLENGE_LENGTH}`} onPress={() => void setChallengeStartDate(shiftISODate(todayISO(), -(CHALLENGE_LENGTH - 1)))} />
            <TestingRow title="Reset to Day 1" body="Sets challenge start date to today" onPress={() => void setChallengeStartDate(todayISO())} />
            <TestingRow title="Onboarding" body="Fill or change your answers — existing ones are kept" onPress={() => router.push({ pathname: "/(app)/onboarding", params: { edit: "1" } })} />
            <TestingRow title="Privacy Policy" onPress={() => router.push("/privacy")} />
            <TestingRow title="Terms of Service" onPress={() => router.push("/terms")} />
          </V>
        }
      />
    </WebPage>
  );
}
