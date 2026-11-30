ALTER TABLE public.plan_supplements ADD COLUMN instructions text NOT NULL DEFAULT '', ADD COLUMN ingredients text NOT NULL DEFAULT '';
CREATE TABLE public.plan_habit_completions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 plan_id uuid NOT NULL REFERENCES public.treatment_plans(id) ON DELETE CASCADE,
 habit_index integer NOT NULL CHECK (habit_index >= 0),
 completed_on date NOT NULL DEFAULT current_date,
 UNIQUE(client_id, plan_id, habit_index, completed_on)
);
GRANT SELECT, INSERT, DELETE ON public.plan_habit_completions TO authenticated;
GRANT ALL ON public.plan_habit_completions TO service_role;
ALTER TABLE public.plan_habit_completions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read own habit completion" ON public.plan_habit_completions FOR SELECT TO authenticated USING (client_id = auth.uid() AND public.has_area_access('clinic'));
CREATE POLICY "Clients complete published plan habits" ON public.plan_habit_completions FOR INSERT TO authenticated WITH CHECK (client_id = auth.uid() AND public.has_area_access('clinic') AND EXISTS (SELECT 1 FROM public.treatment_plans p WHERE p.id = plan_id AND p.client_id = auth.uid() AND p.status = 'published' AND habit_index < cardinality(p.goals)));
CREATE POLICY "Clients undo own habit completion" ON public.plan_habit_completions FOR DELETE TO authenticated USING (client_id = auth.uid() AND public.has_area_access('clinic'));
CREATE POLICY "Care team reads habit completion" ON public.plan_habit_completions FOR SELECT TO authenticated USING (client_id <> auth.uid() AND public.has_clinical_access(client_id));