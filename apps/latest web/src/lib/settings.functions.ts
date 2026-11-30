import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { DEFAULT_REMINDER, reminderSchema } from "@/lib/settings";

export const getReminderPreference = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("reminder_preferences").select("daily_enabled, reminder_time, time_zone").eq("user_id", context.userId).maybeSingle();
    if (error) throw new Error("Unable to load reminder settings.");
    return data ? reminderSchema.parse(data) : DEFAULT_REMINDER;
  });

export const saveReminderPreference = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => reminderSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("reminder_preferences").upsert({ user_id: context.userId, ...data });
    if (error) throw new Error("Unable to save reminder settings.");
    return data;
  });