import { HubMonitoringView } from "@/components/HubMonitoringView";
import { lastDays, type MonitoredClient } from "@/lib/hub-monitoring";

const today = new Date().toISOString().slice(0, 10);
const days = lastDays(today, 30);

const HABITS = ["Move 30 minutes", "Eat the rainbow", "Hydrate well", "Mindset session", "Sleep well"];
const PODS = ["Personalised Precision Pod", "Personalised Precision Powder"];

function sample(id: string, name: string, rate: number): MonitoredClient {
  return {
    id, name, habitCount: HABITS.length, supplementCount: PODS.length, habitNames: HABITS, supplementNames: PODS,
    habitTicks: days.flatMap((d, i) => HABITS.map((_, h) => h).filter((h) => (i * 3 + h) % 10 < rate * 10).map((h) => ({ habit_index: h, completed_on: d }))),
    doseTicks: days.flatMap((d, i) => PODS.map((_, s) => s).filter((s) => (i * 2 + s) % 10 < rate * 10).map((s) => ({ completed_on: d, supplement_index: s }))),
  };
}

const clients = [sample("p1", "Suzzi Hartery", 0.9), sample("p2", "James Liu", 0.5), sample("p3", "Mia Thompson", 0.2)];

export function HubMonitoringPreview({ onHome }: { onHome?: () => void }) {
  return <HubMonitoringView clients={clients} today={today} onHome={onHome} initialOpen={{ id: "p3", date: today }} back={<p className="text-xs text-muted-foreground">Fictional sample clients</p>} />;
}
