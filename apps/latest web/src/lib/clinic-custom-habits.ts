import { z } from "zod";
export const customHabitTitle = z.string().trim().min(1, "Enter a habit.").max(160, "Keep your habit under 160 characters.");
export type CustomHabit = { id: string; title: string; done: boolean };
export function canAddCustomHabit(actorId: string, clientId: string, clinicApproved: boolean, clinicalAccess: boolean): boolean {
  return actorId === clientId ? clinicApproved : clinicalAccess;
}
