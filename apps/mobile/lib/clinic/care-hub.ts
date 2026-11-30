import type { CustomHabit } from "@/lib/clinic/clinic-custom-habits";
export type CarePlan = { id: string; version: number; title: string; summary: string; goals: string[]; published_at: string | null };
export type CareSupplement = { id: string; name: string; dose: string; timing: string; notes: string; instructions: string; ingredients: string };
export type CareResult = { id: string; test_name: string; value: string; unit: string; reference_range: string; flag: "low" | "normal" | "high"; taken_on: string; practitioner_note: string };
export type CareAppointment = { id: string; preferred_time: string; reason: string; status: string; practitioner_note: string; created_at: string };
export type CareMessage = { id: string; sender_id: string; body: string; created_at: string };
export type CareHubData = {
  plan: CarePlan | null;
  customHabits?: CustomHabit[];
  supplements: CareSupplement[];
  takenToday: string[];
  habitsToday: number[];
  dosesLast7: number;
  results: CareResult[];
  appointments: CareAppointment[];
  messages: CareMessage[];
  selfId: string;
};

/** Percent of planned supplement doses taken across the last `days` days, 0 to 100. */
export function adherencePercent(supplementCount: number, dosesTaken: number, days = 7): number {
  if (supplementCount <= 0 || days <= 0) return 0;
  return Math.min(100, Math.round((dosesTaken / (supplementCount * days)) * 100));
}

export function canManageCareRecord(actorId: string, clientId: string): boolean {
  return actorId !== clientId;
}

export function localDate(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function toggleHabit(completed: number[], index: number, done: boolean): number[] {
  return done ? [...new Set([...completed, index])] : completed.filter((i) => i !== index);
}

export function latestResults(results: CareResult[]): CareResult[] {
  const date = results.map((r) => r.taken_on).sort().at(-1);
  return results.filter((r) => r.taken_on === date);
}
