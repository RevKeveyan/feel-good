import { z } from "zod";

export const clinicFormStatusSchema = z.object({
  intakeSubmitted: z.boolean(),
  nextCheckInDate: z.string().nullable(),
  checkInOpen: z.boolean(),
});
export type ClinicFormStatus = z.infer<typeof clinicFormStatusSchema>;

export function canOpenClinicHub(intakeSubmitted: boolean): boolean {
  return intakeSubmitted;
}

export function nextMonthlyDate(submittedAt: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(submittedAt));
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

export function assertCheckInAvailable(status: ClinicFormStatus) {
  if (!status.checkInOpen) throw new Error(status.nextCheckInDate ? `Your next check-in opens on ${formatCheckInDate(status.nextCheckInDate)}.` : "Submit your intake form before completing a check-in.");
}

export function formatCheckInDate(date: string) {
  return new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}