CREATE TABLE public.treatment_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  version integer NOT NULL DEFAULT 1,
  title text NOT NULL DEFAULT 'Treatment plan',
  summary text NOT NULL DEFAULT '',
  goals text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  created_by uuid NOT NULL DEFAULT auth.uid(),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (client_id, version)
);
CREATE TABLE public.plan_supplements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.treatment_plans(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  dose text NOT NULL DEFAULT '',
  timing text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.lab_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  test_name text NOT NULL,
  value text NOT NULL,
  unit text NOT NULL DEFAULT '',
  reference_range text NOT NULL DEFAULT '',
  flag text NOT NULL DEFAULT 'normal' CHECK (flag IN ('low','normal','high')),
  taken_on date NOT NULL DEFAULT current_date,
  practitioner_note text NOT NULL DEFAULT '',
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.supplement_doses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  supplement_id uuid NOT NULL REFERENCES public.plan_supplements(id) ON DELETE CASCADE,
  taken_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (supplement_id, taken_on)
);
CREATE TABLE public.appointment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  preferred_time text NOT NULL,
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','confirmed','declined','completed')),
  practitioner_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.clinic_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL DEFAULT auth.uid(),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.treatment_plans, public.plan_supplements, public.lab_results, public.supplement_doses, public.appointment_requests TO authenticated;
GRANT SELECT, INSERT ON public.clinic_messages TO authenticated;
GRANT ALL ON public.treatment_plans, public.plan_supplements, public.lab_results, public.supplement_doses, public.appointment_requests, public.clinic_messages TO service_role;

ALTER TABLE public.treatment_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_supplements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplement_doses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinic_messages ENABLE ROW LEVEL SECURITY;

-- practitioners/admins manage, never for themselves
CREATE POLICY "Care team manages plans" ON public.treatment_plans FOR ALL TO authenticated
  USING (public.has_clinical_access(client_id) AND client_id <> auth.uid())
  WITH CHECK (public.has_clinical_access(client_id) AND client_id <> auth.uid());
CREATE POLICY "Clients read published plans" ON public.treatment_plans FOR SELECT TO authenticated
  USING (client_id = auth.uid() AND status = 'published' AND public.has_area_access('clinic'));

CREATE POLICY "Care team manages supplements" ON public.plan_supplements FOR ALL TO authenticated
  USING (public.has_clinical_access(client_id) AND client_id <> auth.uid())
  WITH CHECK (public.has_clinical_access(client_id) AND client_id <> auth.uid());
CREATE POLICY "Clients read published supplements" ON public.plan_supplements FOR SELECT TO authenticated
  USING (client_id = auth.uid() AND public.has_area_access('clinic') AND EXISTS (SELECT 1 FROM public.treatment_plans p WHERE p.id = plan_id AND p.status = 'published'));

CREATE POLICY "Care team manages results" ON public.lab_results FOR ALL TO authenticated
  USING (public.has_clinical_access(client_id) AND client_id <> auth.uid())
  WITH CHECK (public.has_clinical_access(client_id) AND client_id <> auth.uid());
CREATE POLICY "Clients read own results" ON public.lab_results FOR SELECT TO authenticated
  USING (client_id = auth.uid() AND public.has_area_access('clinic'));

CREATE POLICY "Care team reads doses" ON public.supplement_doses FOR SELECT TO authenticated
  USING (public.has_clinical_access(client_id) AND client_id <> auth.uid());
CREATE POLICY "Clients read own doses" ON public.supplement_doses FOR SELECT TO authenticated
  USING (client_id = auth.uid() AND public.has_area_access('clinic'));
CREATE POLICY "Clients log own doses" ON public.supplement_doses FOR INSERT TO authenticated
  WITH CHECK (client_id = auth.uid() AND public.has_area_access('clinic') AND EXISTS (SELECT 1 FROM public.plan_supplements s WHERE s.id = supplement_id AND s.client_id = auth.uid()));
CREATE POLICY "Clients remove own doses" ON public.supplement_doses FOR DELETE TO authenticated
  USING (client_id = auth.uid() AND public.has_area_access('clinic'));

CREATE POLICY "Care team manages appointments" ON public.appointment_requests FOR ALL TO authenticated
  USING (public.has_clinical_access(client_id) AND client_id <> auth.uid())
  WITH CHECK (public.has_clinical_access(client_id) AND client_id <> auth.uid());
CREATE POLICY "Clients read own appointments" ON public.appointment_requests FOR SELECT TO authenticated
  USING (client_id = auth.uid() AND public.has_area_access('clinic'));
CREATE POLICY "Clients request appointments" ON public.appointment_requests FOR INSERT TO authenticated
  WITH CHECK (client_id = auth.uid() AND status = 'requested' AND practitioner_note = '' AND public.has_area_access('clinic'));

CREATE POLICY "Care team reads messages" ON public.clinic_messages FOR SELECT TO authenticated
  USING (public.has_clinical_access(client_id) AND client_id <> auth.uid());
CREATE POLICY "Care team sends messages" ON public.clinic_messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND public.has_clinical_access(client_id) AND client_id <> auth.uid());
CREATE POLICY "Clients read own messages" ON public.clinic_messages FOR SELECT TO authenticated
  USING (client_id = auth.uid() AND public.has_area_access('clinic'));
CREATE POLICY "Clients send own messages" ON public.clinic_messages FOR INSERT TO authenticated
  WITH CHECK (client_id = auth.uid() AND sender_id = auth.uid() AND public.has_area_access('clinic'));

CREATE TRIGGER treatment_plans_updated BEFORE UPDATE ON public.treatment_plans FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER appointment_requests_updated BEFORE UPDATE ON public.appointment_requests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();