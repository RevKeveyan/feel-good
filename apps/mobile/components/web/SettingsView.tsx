import { useState, type ReactNode } from "react";
import { Image, Linking } from "react-native";
import { router } from "expo-router";
import { Btn, I, Input, PageLogoRow, T, V } from "@/components/tw";
import { WhatsAppGlyph } from "@/components/ui/WhatsAppGlyph";
import { Bell, CalendarDays, Camera, KeyRound, LayoutGrid, LogOut, Mail, Plus, Watch, X } from "@/components/ui/icons";
import { CONTACT_EMAIL, WHATSAPP_LINK } from "@/lib/contact";
import { DEFAULT_REMINDER, passwordChangeSchema, reminderSchema, type ReminderPreference } from "@/lib/clinic/settings";

export type DeviceStatus = "connected" | "manual" | "none";
export type DeviceRow = { name: string; status: DeviceStatus; detail?: string };

const STATUS_LABEL: Record<DeviceStatus, string> = { connected: "Connected", manual: "Entered by hand", none: "Not connected" };

function formatTimeTyping(text: string) {
  const digits = text.replace(/\D/g, "").slice(0, 4);
  return digits.length <= 2 ? digits : `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

/** Web `components/SettingsView.tsx`. `accountExtra` and `testing` hold the mobile-only controls. */
export function SettingsView({
  devices, displayName, email, deviceNote, onConnect, onRemove, onSignOut, reminder = DEFAULT_REMINDER, onSaveReminder, onChangePassword,
  preview = false, onAppAccess, reminderNote, savedMessage, accountExtra, testing, profilePhoto, onOpenProgress,
}: {
  devices: DeviceRow[];
  displayName: string;
  email: string;
  deviceNote?: string;
  onConnect: (name: string) => void;
  onRemove?: (name: string) => void;
  onSignOut: () => void;
  reminder?: ReminderPreference;
  onSaveReminder: (preference: ReminderPreference) => Promise<unknown>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<unknown>;
  preview?: boolean;
  onAppAccess?: () => void;
  reminderNote?: string;
  savedMessage?: string;
  accountExtra?: ReactNode;
  testing?: ReactNode;
  profilePhoto?: { url: string | null; busy: boolean; onChange: () => void };
  onOpenProgress?: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [preference, setPreference] = useState(reminder);
  const [changingPassword, setChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const linked = devices.filter((d) => d.status !== "none");
  const available = devices.filter((d) => d.status === "none");
  const initials = displayName.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0)).join("").toUpperCase();

  return (
    <V cls="space-y-6 p-6">
      <PageLogoRow><T h cls="font-mono text-[10px]! uppercase tracking-widest! text-primary">Account Settings</T></PageLogoRow>

      <V cls="border-b border-border pb-6">
        <V cls="flex-row items-center gap-2"><I as={Bell} cls="size-5 text-primary" /><T cls="font-heading text-lg font-semibold">Daily check-in reminder</T></V>
        <V cls="mt-4 grid gap-4">
          <V><T cls="text-sm">Reminder time</T><Input cls="mt-2" value={preference.reminder_time} keyboardType="numbers-and-punctuation" placeholder="HH:MM" maxLength={5} onChangeText={(text) => setPreference((previous) => ({ ...previous, reminder_time: formatTimeTyping(text) }))} accessibilityLabel="Reminder time" /></V>
        </V>
        <T cls="mt-3 text-xs leading-5 text-muted-foreground">{preview ? "Example preferences only. No phone alerts are sent from preview." : reminderNote ?? "Your preferred time can be saved now. Phone alerts are not active until notification delivery is connected."}</T>
        <Btn disabled={busy} cls="mt-4 min-h-12 w-full rounded-full" onPress={async () => {
          setFeedback("");
          const parsed = reminderSchema.safeParse({ ...preference, daily_enabled: true });
          if (!parsed.success) { setFeedback("Choose a valid reminder time."); return; }
          setBusy(true);
          try { await onSaveReminder(parsed.data); setFeedback(preview ? "Preview reminder preferences saved." : savedMessage ?? "Reminder preferences saved. Phone alerts still need notification setup."); }
          catch (error) { setFeedback(error instanceof Error ? error.message : "Unable to save reminders."); }
          finally { setBusy(false); }
        }}>Save reminder settings</Btn>
      </V>

      <V cls="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <T cls="font-heading text-lg font-semibold">Devices</T>
        <T cls="mt-1 text-sm text-muted-foreground">Connect a wearable to bring your sleep, heart and activity data into the app.</T>
        {deviceNote ? <V cls="mt-3 rounded-xl bg-background px-3 py-2 ring-1 ring-foreground/10"><T cls="text-xs text-muted-foreground">{deviceNote}</T></V> : null}
        <V cls="mt-4 space-y-2">
          {linked.length === 0 && <V cls="rounded-2xl bg-background px-4 py-3 ring-1 ring-foreground/10"><T cls="text-sm text-muted-foreground">No wearable connected yet.</T></V>}
          {linked.map((device) => (
            <V key={device.name} cls="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-background px-4 py-3 ring-1 ring-foreground/10">
              <I as={Watch} cls="size-5 shrink-0 text-primary" />
              <V cls="min-w-0"><T cls="text-sm font-semibold">{device.name}</T><T cls="text-xs text-muted-foreground">{STATUS_LABEL[device.status]}{device.detail ? `, ${device.detail}` : ""}</T></V>
              {onRemove ? <Btn variant="ghost" size="icon" cls="size-10 rounded-full" accessibilityLabel={`Remove ${device.name}`} onPress={() => onRemove(device.name)}><I as={X} cls="size-4" /></Btn> : <V />}
            </V>
          ))}
        </V>
        {available.length > 0 && (adding ? (
          <V cls="mt-3 rounded-2xl bg-background p-3 ring-1 ring-foreground/10">
            <T cls="px-1 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Choose a wearable</T>
            <V cls="mt-2 grid grid-cols-2 gap-2">{available.map((d) => <Btn key={d.name} variant="outline" cls="h-11 rounded-full text-sm" onPress={() => { onConnect(d.name); setAdding(false); }}>{d.name}</Btn>)}</V>
            <Btn variant="ghost" cls="mt-2 h-10 w-full rounded-full text-xs" onPress={() => setAdding(false)}>Cancel</Btn>
          </V>
        ) : (
          <Btn variant="outline" cls="mt-3 h-12 w-full rounded-full text-sm font-semibold" onPress={() => setAdding(true)}><I as={Plus} cls="size-4" /> Add a wearable</Btn>
        ))}
      </V>

      <V cls="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <T cls="font-heading text-lg font-semibold">Account</T>
        <V cls="mt-3 flex-row items-center gap-3 rounded-2xl bg-background px-4 py-3 ring-1 ring-foreground/10">
          {profilePhoto && (
            <V cls="size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-card">
              {profilePhoto.url
                ? <Image accessibilityLabel="Profile photo" source={{ uri: profilePhoto.url }} style={{ width: 48, height: 48 }} />
                : <T cls="text-sm font-semibold text-muted-foreground">{initials || "FG"}</T>}
            </V>
          )}
          <V cls="min-w-0 flex-1">
            <T cls="text-sm font-semibold">{displayName}</T>
            <T cls="text-xs text-muted-foreground">{email}</T>
          </V>
        </V>
        {profilePhoto && <Btn variant="outline" cls="mt-3 min-h-12 w-full rounded-full" disabled={profilePhoto.busy} onPress={profilePhoto.onChange}><I as={Camera} cls="size-4" />{profilePhoto.busy ? "Updating photo…" : "Change photo"}</Btn>}
        <Btn variant="outline" cls="mt-3 min-h-12 w-full rounded-full" onPress={() => { setChangingPassword((value) => !value); setFeedback(""); }}><I as={KeyRound} cls="size-4" /> Change password</Btn>
        {changingPassword && (
          <V cls="mt-4 space-y-4">
            <V><T cls="text-sm">Current password</T><Input secureTextEntry autoComplete="current-password" value={currentPassword} onChangeText={setCurrentPassword} cls="mt-2" /></V>
            <V><T cls="text-sm">New password</T><Input secureTextEntry autoComplete="new-password" value={newPassword} onChangeText={setNewPassword} cls="mt-2" /></V>
            <V><T cls="text-sm">Confirm new password</T><Input secureTextEntry autoComplete="new-password" value={confirmPassword} onChangeText={setConfirmPassword} cls="mt-2" /></V>
            <Btn disabled={busy} cls="min-h-12 w-full rounded-full" onPress={async () => {
              setFeedback("");
              const parsed = passwordChangeSchema.safeParse({ currentPassword, newPassword, confirmPassword });
              if (!parsed.success) { setFeedback(parsed.error.issues[0]?.message ?? "Check your passwords."); return; }
              setBusy(true);
              try { await onChangePassword(parsed.data.currentPassword, parsed.data.newPassword); setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); setChangingPassword(false); setFeedback(preview ? "Preview only. No password was changed." : "Your password has been changed."); }
              catch (error) { setFeedback(error instanceof Error ? error.message : "Unable to change password."); }
              finally { setBusy(false); }
            }}>{busy ? "Saving" : "Update password"}</Btn>
          </V>
        )}
        <Btn variant="outline" cls="mt-3 h-12 w-full rounded-full text-sm font-semibold" onPress={onSignOut}><I as={LogOut} cls="size-4" /> Sign out</Btn>
        {accountExtra}
      </V>

      {onOpenProgress && <Btn variant="outline" cls="min-h-12 w-full rounded-full" onPress={onOpenProgress}><I as={CalendarDays} cls="size-4" /> My progress</Btn>}

      <V cls="border-t border-border pt-6">
        <T cls="font-heading text-lg font-semibold">App support</T>
        <V cls="mt-4 grid gap-3">
          <Btn variant="outline" cls="min-h-12 w-full rounded-full" onPress={() => void Linking.openURL(WHATSAPP_LINK)}><WhatsAppGlyph size={20} color="#000000" /> Message us</Btn>
          <Btn cls="min-h-12 w-full rounded-full" onPress={() => void Linking.openURL(`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("App Support")}`)}><I as={Mail} cls="size-4" /> Email support</Btn>
        </V>
      </V>
      {feedback ? <V cls="rounded-lg border border-border bg-card p-4"><T cls="text-sm">{feedback}</T></V> : null}
      <Btn variant="outline" cls="min-h-12 w-full rounded-full" onPress={onAppAccess ?? (() => router.push("/(app)/choose"))}><I as={LayoutGrid} cls="size-4" /> App areas</Btn>
      {testing}
    </V>
  );
}
