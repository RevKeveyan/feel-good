import { z } from "zod";

export const reminderSchema = z.object({
  daily_enabled: z.boolean(),
  reminder_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  time_zone: z.string().min(1).max(100).refine((value) => {
    try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; } catch { return false; }
  }, "Choose a valid time zone."),
});
export type ReminderPreference = z.infer<typeof reminderSchema>;
export const DEFAULT_REMINDER: ReminderPreference = { daily_enabled: true, reminder_time: "20:00", time_zone: "Australia/Sydney" };
export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(1024),
  newPassword: z.string().min(8, "Use at least 8 characters.").max(1024),
  confirmPassword: z.string(),
}).refine((value) => value.newPassword === value.confirmPassword, { message: "Your new passwords do not match." })
  .refine((value) => value.currentPassword !== value.newPassword, { message: "Choose a different new password." });