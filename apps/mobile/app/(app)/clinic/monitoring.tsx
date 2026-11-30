import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Btn, I, T, V } from "@/components/tw";
import { HubMonitoringView } from "@/components/web/HubMonitoringView";
import { WebPage } from "@/components/web/common";
import { ChevronLeft } from "@/components/ui/icons";
import { getHubMonitoring } from "@/lib/clinic/api";
import type { MonitoredClient } from "@/lib/clinic/hub-monitoring";

/** Web `/clinic/monitoring`. */
export default function MonitoringScreen() {
  const [clients, setClients] = useState<MonitoredClient[] | null>(null);
  const [error, setError] = useState("");
  useFocusEffect(useCallback(() => {
    void getHubMonitoring().then((d) => setClients(d.clients)).catch((e) => setError(e instanceof Error ? e.message : "Unable to load monitoring."));
  }, []));
  if (error) return <WebPage><V cls="p-6"><T cls="text-sm">{error}</T></V></WebPage>;
  if (!clients) return <WebPage />;
  return (
    <WebPage>
      <HubMonitoringView clients={clients} today={new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Sydney" })} back={<Btn variant="ghost" cls="self-start" onPress={() => router.push("/(app)/admin")}><I as={ChevronLeft} size={16} /> Administration</Btn>} />
    </WebPage>
  );
}
