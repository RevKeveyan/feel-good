import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SettingsView, type DeviceRow } from "@/components/SettingsView";
import { useServerFn } from "@tanstack/react-start";
import { getReminderPreference, saveReminderPreference } from "@/lib/settings.functions";
import { DEFAULT_REMINDER, type ReminderPreference } from "@/lib/settings";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings, The Feel Good Society" },
      {
        name: "description",
        content: "Manage your connected devices and account for The Feel Good Society app.",
      },
      { property: "og:title", content: "Settings, The Feel Good Society" },
      {
        property: "og:description",
        content: "Manage your connected devices and account for The Feel Good Society app.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

/** No device is connected yet, so every row starts honest. */
const DEVICES: DeviceRow[] = [
  { name: "Oura ring", status: "none" },
  { name: "Apple Watch", status: "none" },
  { name: "Fitbit", status: "none" },
  { name: "Garmin", status: "none" },
  { name: "Whoop", status: "none" },
];

function SettingsPage() {
  const navigate = useNavigate();
  const { queryClient } = Route.useRouteContext();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(true);
  const [reminder, setReminder] = useState<ReminderPreference>(DEFAULT_REMINDER);
  const fetchReminder = useServerFn(getReminderPreference);
  const saveReminder = useServerFn(saveReminderPreference);

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadData() {
    setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;
    setEmail(userData.user.email ?? "");
    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("id", userData.user.id)
      .maybeSingle();
    setDisplayName(profile?.display_name ?? "Your account");
    try { setReminder(await fetchReminder()); } catch { toast.error("Unable to load saved reminder settings."); }
    setLoading(false);
  }

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          Loading…
        </div>
      </div>
    );
  }

  return (
    <SettingsView
      devices={DEVICES}
      displayName={displayName}
      email={email}
      reminder={reminder}
      onSaveReminder={(preference) => saveReminder({ data: preference })}
      onChangePassword={async (currentPassword, password) => {
        const { error } = await supabase.auth.updateUser({ password, current_password: currentPassword });
        if (error) throw new Error(error.message);
      }}
      deviceNote="Device connections are being set up. We'll let you know here when yours is ready to connect."
      onConnect={(name) =>
        toast.message(`${name} isn't available to connect yet.`, {
          description: "We'll let you know here when device connections are ready.",
        })
      }
      onSignOut={() => void handleSignOut()}
    />
  );
}
