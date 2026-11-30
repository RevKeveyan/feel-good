import { useState } from "react";
import { toast } from "sonner";
import { SettingsView, type DeviceRow } from "@/components/SettingsView";

/** Fictional, local-only settings data. Nothing here reads or writes client records. */
const DEVICES: DeviceRow[] = [
  { name: "Oura ring", status: "connected", detail: "Synced 8 min ago" },
  { name: "Apple Watch", status: "manual", detail: "Today, 7:10am" },
  { name: "Fitbit", status: "none" },
  { name: "Garmin", status: "none" },
  { name: "Whoop", status: "none" },
];

export function SettingsPreview({ onAppAccess }: { onAppAccess: () => void }) {
  const [devices, setDevices] = useState(DEVICES);
  const set = (name: string, status: DeviceRow["status"], detail?: string) => setDevices((ds) => ds.map((d) => d.name === name ? { ...d, status, detail } : d));
  return (
    <SettingsView
      onAppAccess={onAppAccess}
      devices={devices}
      displayName="Suzzi Hartery"
      email="hello@thefeelgoodsociety.com.au"
      deviceNote="Preview with example data only."
      onConnect={(name) => { set(name, "connected", "Just now"); toast.message("Preview only, nothing was really connected.", { description: name }); }}
      onRemove={(name) => set(name, "none")}
      onSignOut={() => toast.message("Preview mode, you stay signed in.")}
      preview
      onSaveReminder={async () => undefined}
      onChangePassword={async () => undefined}
    />
  );
}
