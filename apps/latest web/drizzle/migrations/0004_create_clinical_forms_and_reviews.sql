CREATE TABLE public.practitioner_clients (
  practitioner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (practitioner_id, client_id),
  CHECK (practitioner_id <> client_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.practitioner_clients TO authenticated;
GRANT ALL ON public.practitioner_clients TO service_role;
ALTER TABLE public.practitioner_clients ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_clinical_access(_client_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.has_role(auth.uid(), 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1
      FROM public.practitioner_clients
      WHERE practitioner_id = auth.uid()
        AND client_id = _client_id
        AND public.has_role(auth.uid(), 'practitioner'::public.app_role)
    );
$$;
GRANT EXECUTE ON FUNCTION public.has_clinical_access(UUID) TO authenticated;

CREATE POLICY "Administrators manage practitioner assignments"
ON public.practitioner_clients FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Practitioners read own assignments"
ON public.practitioner_clients FOR SELECT TO authenticated
USING (practitioner_id = auth.uid() AND public.has_role(auth.uid(), 'practitioner'::public.app_role));
CREATE POLICY "Clients read own care team assignments"
ON public.practitioner_clients FOR SELECT TO authenticated
USING (client_id = auth.uid());

CREATE POLICY "Practitioners view assigned profiles"
ON public.profiles FOR SELECT TO authenticated
USING (public.has_clinical_access(id));

CREATE TABLE public.clinic_intakes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  form_version TEXT NOT NULL DEFAULT '2026-11-27',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted')),
  current_step SMALLINT NOT NULL DEFAULT 1 CHECK (current_step BETWEEN 1 AND 8),
  responses JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(responses) = 'object'),
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((status = 'draft' AND submitted_at IS NULL) OR (status = 'submitted' AND submitted_at IS NOT NULL))
);
GRANT SELECT, INSERT, UPDATE ON public.clinic_intakes TO authenticated;
GRANT ALL ON public.clinic_intakes TO service_role;
ALTER TABLE public.clinic_intakes ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER set_clinic_intakes_updated_at BEFORE UPDATE ON public.clinic_intakes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY "Clinic intake access gate"
ON public.clinic_intakes AS RESTRICTIVE FOR ALL TO authenticated
USING (public.has_clinical_access(user_id) OR (auth.uid() = user_id AND public.has_area_access('clinic'::text)))
WITH CHECK (public.has_clinical_access(user_id) OR (auth.uid() = user_id AND public.has_area_access('clinic'::text)));
CREATE POLICY "Clients read own intake"
ON public.clinic_intakes FOR SELECT TO authenticated
USING (auth.uid() = user_id);
CREATE POLICY "Clinical reviewers read intakes"
ON public.clinic_intakes FOR SELECT TO authenticated
USING (public.has_clinical_access(user_id));
CREATE POLICY "Clients create own intake draft"
ON public.clinic_intakes FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id AND status = 'draft' AND submitted_at IS NULL);
CREATE POLICY "Clients update own draft or submit intake"
ON public.clinic_intakes FOR UPDATE TO authenticated
USING (auth.uid() = user_id AND status = 'draft')
WITH CHECK (auth.uid() = user_id AND status IN ('draft', 'submitted'));

CREATE TABLE public.clinic_monthly_check_ins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reporting_month DATE NOT NULL CHECK (date_trunc('month', reporting_month)::date = reporting_month),
  form_version TEXT NOT NULL DEFAULT '2026-11-27',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted')),
  responses JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(responses) = 'object'),
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, reporting_month),
  CHECK ((status = 'draft' AND submitted_at IS NULL) OR (status = 'submitted' AND submitted_at IS NOT NULL))
);
GRANT SELECT, INSERT, UPDATE ON public.clinic_monthly_check_ins TO authenticated;
GRANT ALL ON public.clinic_monthly_check_ins TO service_role;
ALTER TABLE public.clinic_monthly_check_ins ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER set_monthly_check_ins_updated_at BEFORE UPDATE ON public.clinic_monthly_check_ins FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY "Monthly check-in access gate"
ON public.clinic_monthly_check_ins AS RESTRICTIVE FOR ALL TO authenticated
USING (public.has_clinical_access(user_id) OR (auth.uid() = user_id AND public.has_area_access('clinic'::text)))
WITH CHECK (public.has_clinical_access(user_id) OR (auth.uid() = user_id AND public.has_area_access('clinic'::text)));
CREATE POLICY "Clients read own monthly check-ins"
ON public.clinic_monthly_check_ins FOR SELECT TO authenticated
USING (auth.uid() = user_id);
CREATE POLICY "Clinical reviewers read monthly check-ins"
ON public.clinic_monthly_check_ins FOR SELECT TO authenticated
USING (public.has_clinical_access(user_id));
CREATE POLICY "Clients create own monthly draft"
ON public.clinic_monthly_check_ins FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id AND status = 'draft' AND submitted_at IS NULL);
CREATE POLICY "Clients update own monthly draft or submit"
ON public.clinic_monthly_check_ins FOR UPDATE TO authenticated
USING (auth.uid() = user_id AND status = 'draft')
WITH CHECK (auth.uid() = user_id AND status IN ('draft', 'submitted'));

CREATE TABLE public.clinical_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  record_type TEXT NOT NULL CHECK (record_type IN ('intake', 'monthly_check_in')),
  record_id UUID NOT NULL,
  reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  summary TEXT NOT NULL DEFAULT '' CHECK (char_length(summary) <= 10000),
  safety_flags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.clinical_reviews TO authenticated;
GRANT ALL ON public.clinical_reviews TO service_role;
ALTER TABLE public.clinical_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clinical reviewers read reviews"
ON public.clinical_reviews FOR SELECT TO authenticated
USING (public.has_clinical_access(client_id));
CREATE POLICY "Clinical reviewers create reviews"
ON public.clinical_reviews FOR INSERT TO authenticated
WITH CHECK (reviewer_id = auth.uid() AND public.has_clinical_access(client_id));

CREATE TABLE public.clinical_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  actor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  record_type TEXT NOT NULL CHECK (record_type IN ('intake', 'monthly_check_in', 'review', 'document', 'plan')),
  record_id UUID,
  action TEXT NOT NULL CHECK (char_length(action) <= 100),
  details JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.clinical_audit_events TO authenticated;
GRANT ALL ON public.clinical_audit_events TO service_role;
ALTER TABLE public.clinical_audit_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clinical reviewers read audit events"
ON public.clinical_audit_events FOR SELECT TO authenticated
USING (public.has_clinical_access(client_id));
CREATE POLICY "Clinical reviewers create audit events"
ON public.clinical_audit_events FOR INSERT TO authenticated
WITH CHECK (actor_id = auth.uid() AND public.has_clinical_access(client_id));
CREATE POLICY "Clients audit own form submissions"
ON public.clinical_audit_events FOR INSERT TO authenticated
WITH CHECK (actor_id = auth.uid() AND client_id = auth.uid() AND action IN ('intake_submitted', 'check_in_submitted') AND public.has_area_access('clinic'::text));