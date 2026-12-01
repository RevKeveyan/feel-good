import { useState } from "react";
import { Bell, KeyRound, LayoutGrid, Mail, LogOut, Plus, Watch, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { PageLogoRow } from "@/components/BrandLogo";
import { Input } from "@/components/ui/input";
import { WhatsAppGlyph } from "@/components/WhatsAppContact";
import { CONTACT_EMAIL, WHATSAPP_LINK } from "@/lib/contact";
import { DEFAULT_REMINDER, passwordChangeSchema, reminderSchema, type ReminderPreference } from "@/lib/settings";

export type DeviceStatus = "connected" | "manual" | "none";

export type DeviceRow = {
  name: string;
  status: DeviceStatus;
  detail?: string;
};

export type SettingsViewProps = {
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
};

const STATUS_LABEL: Record<DeviceStatus, string> = {
  connected: "Connected",
  manual: "Entered by hand",
  none: "Not connected",
};

function statusPill(status: DeviceStatus) {
  const base = "shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold";
  return status === "none"
    ? `${base} bg-card ring-1 ring-foreground/15`
    : `${base} bg-primary text-primary-foreground`;
}

export function SettingsView({
  devices,
  displayName,
  email,
  deviceNote,
  onConnect,
  onRemove,
  onSignOut,
  reminder = DEFAULT_REMINDER,
  onSaveReminder,
  onChangePassword,
  preview = false,
  onAppAccess,
}: SettingsViewProps) {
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
  return (
    <div className="space-y-6 p-6">
      <header>
        <PageLogoRow>
          <div>
            <h1 className="font-mono text-[10px]! uppercase tracking-widest! text-primary">Account Settings</h1>
          </div>
        </PageLogoRow>
      </header>

      <section className="border-b border-border pb-6">
        <h2 className="flex items-center gap-2 font-heading text-lg font-semibold"><Bell className="size-5 text-primary" /> Daily check-in reminder</h2>
        <div className="mt-4 grid gap-4">
          <label className="text-sm">Reminder time<Input type="time" value={preference.reminder_time} onChange={(event) => setPreference((previous) => ({ ...previous, reminder_time: event.target.value }))} className="mt-2" /></label>
        </div>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">{preview ? "Example preferences only. No phone alerts are sent from preview." : "Your preferred time can be saved now. Phone alerts are not active until notification delivery is connected."}</p>
        <Button disabled={busy} className="mt-4 min-h-12 w-full rounded-full" onClick={async () => { setFeedback(""); const parsed = reminderSchema.safeParse({ ...preference, daily_enabled: true }); if (!parsed.success) { setFeedback("Choose a valid reminder time."); return; } setBusy(true); try { await onSaveReminder(parsed.data); setFeedback(preview ? "Preview reminder preferences saved." : "Reminder preferences saved. Phone alerts still need notification setup."); } catch (error) { setFeedback(error instanceof Error ? error.message : "Unable to save reminders."); } finally { setBusy(false); } }}>Save reminder settings</Button>
      </section>

      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="font-heading text-lg font-semibold">Devices</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Connect a wearable to bring your sleep, heart and activity data into the app.
        </p>
        {deviceNote && (
          <p className="mt-3 rounded-xl bg-background px-3 py-2 text-xs text-muted-foreground ring-1 ring-foreground/10">
            {deviceNote}
          </p>
        )}
        <div className="mt-4 space-y-2">
          {linked.length === 0 && <p className="rounded-2xl bg-background px-4 py-3 text-sm text-muted-foreground ring-1 ring-foreground/10">No wearable connected yet.</p>}
          {linked.map((device) => (
            <div key={device.name} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-background px-4 py-3 ring-1 ring-foreground/10">
              <Watch className="size-5 shrink-0 text-primary" />
              <div className="min-w-0">
                <p className="text-sm font-semibold">{device.name}</p>
                <p className="text-xs text-muted-foreground">{STATUS_LABEL[device.status]}{device.detail ? `, ${device.detail}` : ""}</p>
              </div>
              {onRemove && <Button variant="ghost" size="icon" className="size-10 rounded-full" aria-label={`Remove ${device.name}`} onClick={() => onRemove(device.name)}><X className="size-4" /></Button>}
            </div>
          ))}
        </div>
        {available.length > 0 && (adding ? (
          <div className="mt-3 rounded-2xl bg-background p-3 ring-1 ring-foreground/10">
            <p className="px-1 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Choose a wearable</p>
            <div className="mt-2 grid grid-cols-2 gap-2">{available.map((d) => <Button key={d.name} variant="outline" className="h-11 rounded-full text-sm" onClick={() => { onConnect(d.name); setAdding(false); }}>{d.name}</Button>)}</div>
            <Button variant="ghost" className="mt-2 h-10 w-full rounded-full text-xs" onClick={() => setAdding(false)}>Cancel</Button>
          </div>
        ) : (
          <Button variant="outline" className="mt-3 h-12 w-full rounded-full text-sm font-semibold" onClick={() => setAdding(true)}><Plus className="size-4" /> Add a wearable</Button>
        ))}
      </section>

      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="font-heading text-lg font-semibold">Account</h2>
        <div className="mt-3 rounded-2xl bg-background px-4 py-3 ring-1 ring-foreground/10">
          <p className="text-sm font-semibold [overflow-wrap:anywhere]">{displayName}</p>
          <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{email}</p>
        </div>
        <Button variant="outline" className="mt-3 min-h-12 w-full rounded-full" onClick={() => { setChangingPassword((value) => !value); setFeedback(""); }}><KeyRound className="size-4" /> Change password</Button>
        {changingPassword && <form className="mt-4 space-y-4" onSubmit={async (event) => { event.preventDefault(); setFeedback(""); const parsed = passwordChangeSchema.safeParse({ currentPassword, newPassword, confirmPassword }); if (!parsed.success) { setFeedback(parsed.error.issues[0]?.message ?? "Check your passwords."); return; } setBusy(true); try { await onChangePassword(parsed.data.currentPassword, parsed.data.newPassword); setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); setChangingPassword(false); setFeedback(preview ? "Preview only. No password was changed." : "Your password has been changed."); } catch (error) { setFeedback(error instanceof Error ? error.message : "Unable to change password."); } finally { setBusy(false); } }}>
          <label className="block text-sm">Current password<Input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required className="mt-2" /></label>
          <label className="block text-sm">New password<Input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required minLength={8} className="mt-2" /></label>
          <label className="block text-sm">Confirm new password<Input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={8} className="mt-2" /></label>
          <Button type="submit" disabled={busy} className="min-h-12 w-full rounded-full">{busy ? "Saving" : "Update password"}</Button>
        </form>}
        <Button
          variant="outline"
          className="mt-3 h-12 w-full rounded-full text-sm font-semibold"
          onClick={onSignOut}
        >
          <LogOut className="size-4" /> Sign out
        </Button>
      </section>
      <section className="border-t border-border pt-6">
        <h2 className="font-heading text-lg font-semibold">App support</h2>
        <div className="mt-4 grid gap-3"><Button asChild variant="outline" className="min-h-12 w-full rounded-full hover:bg-secondary hover:text-secondary-foreground"><a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer"><WhatsAppGlyph className="size-5" /> Message us</a></Button><Button asChild className="min-h-12 w-full rounded-full hover:bg-secondary hover:text-secondary-foreground"><a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("App Support")}`}><Mail className="size-4" /> Email support</a></Button></div>
      </section>
      {feedback && <p role="status" className="rounded-lg border border-border bg-card p-4 text-sm">{feedback}</p>}
      {onAppAccess ? <Button variant="outline" className="min-h-12 w-full rounded-full" onClick={onAppAccess}><LayoutGrid className="size-4" /> App areas</Button> : <Button asChild variant="outline" className="min-h-12 w-full rounded-full"><Link to="/app"><LayoutGrid className="size-4" /> App areas</Link></Button>}
    </div>
  );
}
