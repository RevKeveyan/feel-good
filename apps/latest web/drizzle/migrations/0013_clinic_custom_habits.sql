CREATE TABLE public.clinic_custom_habits (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 160),
 created_by uuid NOT NULL DEFAULT auth.uid(),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(id, client_id)
);
GRANT SELECT, INSERT ON public.clinic_custom_habits TO authenticated;
GRANT ALL ON public.clinic_custom_habits TO service_role;
ALTER TABLE public.clinic_custom_habits ENABLE ROW LEVEL SECURITY;
CREATE POLICY custom_habits_read ON public.clinic_custom_habits FOR SELECT TO authenticated USING ((client_id = auth.uid() AND public.has_area_access('clinic')) OR (client_id <> auth.uid() AND public.has_clinical_access(client_id)));
CREATE POLICY custom_habits_add ON public.clinic_custom_habits FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid() AND ((client_id = auth.uid() AND public.has_area_access('clinic')) OR (client_id <> auth.uid() AND public.has_clinical_access(client_id))));
CREATE INDEX clinic_custom_habits_client ON public.clinic_custom_habits(client_id);
CREATE TABLE public.clinic_custom_habit_completions (
 habit_id uuid NOT NULL,
 client_id uuid NOT NULL,
 completed_on date NOT NULL,
 PRIMARY KEY(habit_id, completed_on),
 FOREIGN KEY(habit_id, client_id) REFERENCES public.clinic_custom_habits(id, client_id) ON DELETE CASCADE
);
GRANT SELECT, INSERT, DELETE ON public.clinic_custom_habit_completions TO authenticated;
GRANT ALL ON public.clinic_custom_habit_completions TO service_role;
ALTER TABLE public.clinic_custom_habit_completions ENABLE ROW LEVEL SECURITY;
CREATE POLICY custom_habit_ticks_read ON public.clinic_custom_habit_completions FOR SELECT TO authenticated USING ((client_id = auth.uid() AND public.has_area_access('clinic')) OR (client_id <> auth.uid() AND public.has_clinical_access(client_id)));
CREATE POLICY custom_habit_ticks_add ON public.clinic_custom_habit_completions FOR INSERT TO authenticated WITH CHECK (client_id = auth.uid() AND public.has_area_access('clinic'));
CREATE POLICY custom_habit_ticks_remove ON public.clinic_custom_habit_completions FOR DELETE TO authenticated USING (client_id = auth.uid() AND public.has_area_access('clinic'));
CREATE INDEX clinic_custom_habit_ticks_client ON public.clinic_custom_habit_completions(client_id, completed_on);