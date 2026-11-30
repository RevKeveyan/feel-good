export type MonitoredClient = {
  id: string;
  name: string;
  habitCount: number;
  supplementCount: number;
  habitNames?: string[];
  supplementNames?: string[];
  customHabits?: { id: string; title: string; createdOn: string; completedDates: string[] }[];
  habitTicks: { habit_index: number; completed_on: string }[];
  doseTicks: { completed_on: string; supplement_index?: number }[];
};

export type ClientActivity = {
  id: string;
  name: string;
  habitPercent: number;
  dosePercent: number;
  days: { date: string; ticks: number; possible: number }[];
  lastActive: string | null;
};

export type ClientDayDetail = {
  date: string;
  habits: { name: string; done: boolean }[];
  supplements: { name: string; done: boolean }[];
};

export function lastDays(today: string, days = 7): string[] {
  const base = new Date(`${today}T00:00:00Z`);
  return Array.from({ length: days }, (_, i) => new Date(base.getTime() - (days - 1 - i) * 86400000).toISOString().slice(0, 10));
}

/** Filter already-authorised clients and summarise only the inclusive selected date range. */
export function filterMonitoring(clients: MonitoredClient[], clientId: string, from: string, to: string): ClientActivity[] {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return [];
  const days = Math.round((end - start) / 86400000) + 1;
  return clients.filter((client) => !clientId || client.id === clientId)
    .map((client) => summariseActivity(client, to, days))
    .sort((a, b) => (a.habitPercent + a.dosePercent) - (b.habitPercent + b.dosePercent));
}

/** Share of possible Feel Good Hub ticks (habits and supplement doses) completed over the window, 0 to 100. */
export function summariseActivity(c: MonitoredClient, today: string, days = 7): ClientActivity {
  const window = lastDays(today, days); const inWindow = new Set(window);
  const habits = c.habitTicks.filter((t) => inWindow.has(t.completed_on) && t.habit_index < c.habitCount);
  const doses = c.doseTicks.filter((t) => inWindow.has(t.completed_on));
  const custom = c.customHabits ?? [];
  const customPossible = window.reduce((total, date) => total + custom.filter((h) => h.createdOn <= date).length, 0);
  const customTicks = custom.reduce((total, habit) => total + habit.completedDates.filter((date) => inWindow.has(date) && date >= habit.createdOn).length, 0);
  const pct = (n: number, per: number) => (per ? Math.min(100, Math.round((n / (per * days)) * 100)) : 0);
  const all = [...c.habitTicks.map((t) => t.completed_on), ...c.doseTicks.map((t) => t.completed_on)].sort();
  return {
    id: c.id, name: c.name, habitPercent: c.habitCount * days + customPossible ? Math.min(100, Math.round((habits.length + customTicks) / (c.habitCount * days + customPossible) * 100)) : 0, dosePercent: pct(doses.length, c.supplementCount),
    days: window.map((date) => ({ date, ticks: habits.filter((t) => t.completed_on === date).length + doses.filter((t) => t.completed_on === date).length + custom.filter((h) => h.createdOn <= date && h.completedDates.includes(date)).length, possible: c.habitCount + c.supplementCount + custom.filter((h) => h.createdOn <= date).length })),
    lastActive: [...all, ...custom.flatMap((h) => h.completedDates)].sort().at(-1) ?? null,
  };
}

/** What the client saw on one day in their Feel Good Hub: each habit and each pod or powder, ticked or not. */
export function clientDayDetail(c: MonitoredClient, date: string): ClientDayDetail {
  const habitNames = c.habitNames ?? [];
  const supplementNames = c.supplementNames ?? [];
  return {
    date,
    habits: [...Array.from({ length: c.habitCount }, (_, i) => ({
      name: habitNames[i] ?? `Habit ${i + 1}`,
      done: c.habitTicks.some((t) => t.completed_on === date && t.habit_index === i),
    })), ...(c.customHabits ?? []).filter((h) => h.createdOn <= date).map((h) => ({ name: h.title, done: h.completedDates.includes(date) }))],
    supplements: Array.from({ length: c.supplementCount }, (_, i) => ({
      name: supplementNames[i] ?? `Pod or powder ${i + 1}`,
      done: c.doseTicks.some((t) => t.completed_on === date && t.supplement_index === i),
    })),
  };
}
