-- Web parity, part 2: bring this project (the single shared database for web and mobile)
-- up to the schema of the latest web app (apps/latest web/drizzle/migrations 0000-0014).
--
-- Differences from the web files, all to keep existing users and the published mobile build working:
--  * Area approvals move to public.app_area_access (web model). Existing profiles.challenge_status /
--    clinic_status values are copied in, and both stores are kept in sync by triggers so older app
--    versions that still read/write the profile columns keep working.
--  * challenge_approved() / clinic_approved() (used by existing Challenge policies) now read
--    app_area_access, still with the admin bypass they always had.
--  * Statements are idempotent (IF NOT EXISTS / DROP ... IF EXISTS) because this project's history
--    differs from the web database's.
--  * The web's restrictive "Challenge approval gate" table policies are not added: the existing
--    Challenge policies here already require challenge approval (plus the admin bypass).

------------------------------------------------------------------ area access (web 0002)

CREATE TABLE IF NOT EXISTS public.app_area_access (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  area text NOT NULL CHECK (area IN ('challenge', 'clinic')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined')),
  requested_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  PRIMARY KEY (user_id, area)
);
GRANT SELECT, INSERT, UPDATE ON public.app_area_access TO authenticated;
GRANT ALL ON public.app_area_access TO service_role;
ALTER TABLE public.app_area_access ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members read own access" ON public.app_area_access;
CREATE POLICY "Members read own access" ON public.app_area_access FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS "Admins manage area approvals" ON public.app_area_access;
CREATE POLICY "Admins manage area approvals" ON public.app_area_access FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Carry over every existing approval decision from the profile columns.
INSERT INTO public.app_area_access (user_id, area, status)
SELECT p.id, a.area,
  CASE CASE a.area WHEN 'challenge' THEN p.challenge_status ELSE p.clinic_status END
    WHEN 'approved' THEN 'approved' WHEN 'not_approved' THEN 'declined' ELSE 'pending' END
FROM public.profiles p CROSS JOIN (VALUES ('challenge'), ('clinic')) AS a(area)
ON CONFLICT (user_id, area) DO NOTHING;

CREATE OR REPLACE FUNCTION public.has_area_access(_area text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.app_area_access WHERE user_id = auth.uid() AND area = _area AND status = 'approved');
$$;
REVOKE ALL ON FUNCTION public.has_area_access(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_area_access(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.request_area_access(_area text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR _area NOT IN ('challenge', 'clinic') THEN RAISE EXCEPTION 'Invalid access request'; END IF;
  INSERT INTO public.app_area_access (user_id, area, status) VALUES (auth.uid(), _area, 'pending') ON CONFLICT (user_id, area) DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION public.request_area_access(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_area_access(text) TO authenticated;

-- Existing Challenge/Clinic policies call these; app_area_access is now the source of truth.
CREATE OR REPLACE FUNCTION public.challenge_approved(_uid uuid DEFAULT auth.uid()) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_admin(_uid) OR EXISTS (SELECT 1 FROM public.app_area_access WHERE user_id = _uid AND area = 'challenge' AND status = 'approved');
$$;
CREATE OR REPLACE FUNCTION public.clinic_approved(_uid uuid DEFAULT auth.uid()) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_admin(_uid) OR EXISTS (SELECT 1 FROM public.app_area_access WHERE user_id = _uid AND area = 'clinic' AND status = 'approved');
$$;

-- Two-way sync between app_area_access and the legacy profile columns.
CREATE OR REPLACE FUNCTION public.sync_access_to_profile() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE legacy text := CASE NEW.status WHEN 'approved' THEN 'approved' WHEN 'declined' THEN 'not_approved' ELSE 'awaiting' END;
BEGIN
  IF current_setting('app.access_sync', true) = 'on' THEN RETURN NEW; END IF;
  PERFORM set_config('app.access_sync', 'on', true);
  IF NEW.area = 'challenge' THEN
    UPDATE public.profiles SET challenge_status = legacy WHERE id = NEW.user_id AND challenge_status IS DISTINCT FROM legacy;
  ELSE
    UPDATE public.profiles SET clinic_status = legacy WHERE id = NEW.user_id AND clinic_status IS DISTINCT FROM legacy;
  END IF;
  PERFORM set_config('app.access_sync', 'off', true);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS app_area_access_sync_profile ON public.app_area_access;
CREATE TRIGGER app_area_access_sync_profile AFTER INSERT OR UPDATE ON public.app_area_access
  FOR EACH ROW EXECUTE FUNCTION public.sync_access_to_profile();

CREATE OR REPLACE FUNCTION public.sync_profile_to_access() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF current_setting('app.access_sync', true) = 'on' THEN RETURN NEW; END IF;
  PERFORM set_config('app.access_sync', 'on', true);
  IF NEW.challenge_status IS DISTINCT FROM OLD.challenge_status THEN
    INSERT INTO public.app_area_access (user_id, area, status, reviewed_by, reviewed_at)
    VALUES (NEW.id, 'challenge', CASE NEW.challenge_status WHEN 'approved' THEN 'approved' WHEN 'not_approved' THEN 'declined' ELSE 'pending' END, auth.uid(), now())
    ON CONFLICT (user_id, area) DO UPDATE SET status = EXCLUDED.status, reviewed_by = EXCLUDED.reviewed_by, reviewed_at = EXCLUDED.reviewed_at;
  END IF;
  IF NEW.clinic_status IS DISTINCT FROM OLD.clinic_status THEN
    INSERT INTO public.app_area_access (user_id, area, status, reviewed_by, reviewed_at)
    VALUES (NEW.id, 'clinic', CASE NEW.clinic_status WHEN 'approved' THEN 'approved' WHEN 'not_approved' THEN 'declined' ELSE 'pending' END, auth.uid(), now())
    ON CONFLICT (user_id, area) DO UPDATE SET status = EXCLUDED.status, reviewed_by = EXCLUDED.reviewed_by, reviewed_at = EXCLUDED.reviewed_at;
  END IF;
  PERFORM set_config('app.access_sync', 'off', true);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS profiles_sync_access ON public.profiles;
CREATE TRIGGER profiles_sync_access AFTER UPDATE OF challenge_status, clinic_status ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_profile_to_access();

-- Members may not change their own status columns, except through the sync above.
CREATE OR REPLACE FUNCTION public.protect_profile_access_statuses() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.is_admin(auth.uid()) OR current_setting('app.access_sync', true) = 'on' THEN RETURN NEW; END IF;
  IF NEW.challenge_status IS DISTINCT FROM OLD.challenge_status OR NEW.clinic_status IS DISTINCT FROM OLD.clinic_status THEN
    RAISE EXCEPTION 'Access status can only be changed by an admin';
  END IF;
  RETURN NEW;
END;
$$;

------------------------------------------------------------------ client documents (web 0000, 0001, 0009)

CREATE TABLE IF NOT EXISTS public.client_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL,
  storage_path text NOT NULL,
  file_name text,
  uploaded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, kind)
);
ALTER TABLE public.client_documents DROP CONSTRAINT IF EXISTS client_documents_kind_check;
ALTER TABLE public.client_documents ADD CONSTRAINT client_documents_kind_check
  CHECK (kind IN ('pathology', 'treatment_plan', 'personalised_pod') OR kind ~ '^client_upload:[0-9a-f-]{36}$');
GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_documents TO authenticated;
GRANT ALL ON public.client_documents TO service_role;
ALTER TABLE public.client_documents ENABLE ROW LEVEL SECURITY;
DROP TRIGGER IF EXISTS client_documents_updated ON public.client_documents;
CREATE TRIGGER client_documents_updated BEFORE UPDATE ON public.client_documents FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Keep the clinician PDFs already uploaded through the old mobile Clinic screen.
INSERT INTO public.client_documents (user_id, kind, storage_path, created_at, updated_at)
SELECT user_id, CASE doc_type WHEN 'pathology' THEN 'pathology' WHEN 'treatment' THEN 'treatment_plan' ELSE 'personalised_pod' END, storage_path, created_at, updated_at
FROM public.clinic_documents
ON CONFLICT (user_id, kind) DO NOTHING;

CREATE OR REPLACE FUNCTION public.valid_client_upload(_kind text, _path text, _user_id uuid, _file_name text, _uploaded_by uuid) RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$
  SELECT _kind ~ '^client_upload:[0-9a-f-]{36}$' AND _path LIKE _user_id::text || '/uploads/%' AND _uploaded_by = _user_id AND char_length(_file_name) BETWEEN 1 AND 255;
$$;

------------------------------------------------------------------ clinical forms and reviews (web 0004, 0005)

CREATE TABLE IF NOT EXISTS public.practitioner_clients (
  practitioner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (practitioner_id, client_id),
  CHECK (practitioner_id <> client_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.practitioner_clients TO authenticated;
GRANT ALL ON public.practitioner_clients TO service_role;
ALTER TABLE public.practitioner_clients ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_clinical_access(_client_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT public.has_role(auth.uid(), 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.practitioner_clients
      WHERE practitioner_id = auth.uid() AND client_id = _client_id
        AND public.has_role(auth.uid(), 'practitioner'::public.app_role)
    );
$$;
GRANT EXECUTE ON FUNCTION public.has_clinical_access(uuid) TO authenticated;

DROP POLICY IF EXISTS "Administrators manage practitioner assignments" ON public.practitioner_clients;
CREATE POLICY "Administrators manage practitioner assignments" ON public.practitioner_clients FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS "Practitioners read own assignments" ON public.practitioner_clients;
CREATE POLICY "Practitioners read own assignments" ON public.practitioner_clients FOR SELECT TO authenticated
  USING (practitioner_id = auth.uid() AND public.has_role(auth.uid(), 'practitioner'::public.app_role));
DROP POLICY IF EXISTS "Clients read own care team assignments" ON public.practitioner_clients;
CREATE POLICY "Clients read own care team assignments" ON public.practitioner_clients FOR SELECT TO authenticated USING (client_id = auth.uid());

DROP POLICY IF EXISTS "Practitioners view assigned profiles" ON public.profiles;
CREATE POLICY "Practitioners view assigned profiles" ON public.profiles FOR SELECT TO authenticated USING (public.has_clinical_access(id));

CREATE TABLE IF NOT EXISTS public.clinic_intakes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  form_version text NOT NULL DEFAULT '2026-11-27',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted')),
  current_step smallint NOT NULL DEFAULT 1 CHECK (current_step BETWEEN 1 AND 8),
  responses jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(responses) = 'object'),
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((status = 'draft' AND submitted_at IS NULL) OR (status = 'submitted' AND submitted_at IS NOT NULL))
);
GRANT SELECT, INSERT, UPDATE ON public.clinic_intakes TO authenticated;
GRANT ALL ON public.clinic_intakes TO service_role;
ALTER TABLE public.clinic_intakes ENABLE ROW LEVEL SECURITY;
DROP TRIGGER IF EXISTS set_clinic_intakes_updated_at ON public.clinic_intakes;
CREATE TRIGGER set_clinic_intakes_updated_at BEFORE UPDATE ON public.clinic_intakes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "Clinic intake access gate" ON public.clinic_intakes;
CREATE POLICY "Clinic intake access gate" ON public.clinic_intakes AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.has_clinical_access(user_id) OR (auth.uid() = user_id AND public.has_area_access('clinic'::text)))
  WITH CHECK (public.has_clinical_access(user_id) OR (auth.uid() = user_id AND public.has_area_access('clinic'::text)));
DROP POLICY IF EXISTS "Clients read own intake" ON public.clinic_intakes;
CREATE POLICY "Clients read own intake" ON public.clinic_intakes FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Clinical reviewers read intakes" ON public.clinic_intakes;
CREATE POLICY "Clinical reviewers read intakes" ON public.clinic_intakes FOR SELECT TO authenticated USING (public.has_clinical_access(user_id));
DROP POLICY IF EXISTS "Clients create own intake draft" ON public.clinic_intakes;
CREATE POLICY "Clients create own intake draft" ON public.clinic_intakes FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'draft' AND submitted_at IS NULL);
DROP POLICY IF EXISTS "Clients update own draft or submit intake" ON public.clinic_intakes;
CREATE POLICY "Clients update own draft or submit intake" ON public.clinic_intakes FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND status = 'draft') WITH CHECK (auth.uid() = user_id AND status IN ('draft', 'submitted'));

CREATE TABLE IF NOT EXISTS public.clinic_monthly_check_ins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reporting_month date NOT NULL CHECK (date_trunc('month', reporting_month)::date = reporting_month),
  form_version text NOT NULL DEFAULT '2026-11-27',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted')),
  responses jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(responses) = 'object'),
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, reporting_month),
  CHECK ((status = 'draft' AND submitted_at IS NULL) OR (status = 'submitted' AND submitted_at IS NOT NULL))
);
GRANT SELECT, INSERT, UPDATE ON public.clinic_monthly_check_ins TO authenticated;
GRANT ALL ON public.clinic_monthly_check_ins TO service_role;
ALTER TABLE public.clinic_monthly_check_ins ENABLE ROW LEVEL SECURITY;
DROP TRIGGER IF EXISTS set_monthly_check_ins_updated_at ON public.clinic_monthly_check_ins;
CREATE TRIGGER set_monthly_check_ins_updated_at BEFORE UPDATE ON public.clinic_monthly_check_ins FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "Monthly check-in access gate" ON public.clinic_monthly_check_ins;
CREATE POLICY "Monthly check-in access gate" ON public.clinic_monthly_check_ins AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.has_clinical_access(user_id) OR (auth.uid() = user_id AND public.has_area_access('clinic'::text)))
  WITH CHECK (public.has_clinical_access(user_id) OR (auth.uid() = user_id AND public.has_area_access('clinic'::text)));
DROP POLICY IF EXISTS "Clients read own monthly check-ins" ON public.clinic_monthly_check_ins;
CREATE POLICY "Clients read own monthly check-ins" ON public.clinic_monthly_check_ins FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Clinical reviewers read monthly check-ins" ON public.clinic_monthly_check_ins;
CREATE POLICY "Clinical reviewers read monthly check-ins" ON public.clinic_monthly_check_ins FOR SELECT TO authenticated USING (public.has_clinical_access(user_id));
DROP POLICY IF EXISTS "Clients create own monthly draft" ON public.clinic_monthly_check_ins;
CREATE POLICY "Clients create own monthly draft" ON public.clinic_monthly_check_ins FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'draft' AND submitted_at IS NULL);
DROP POLICY IF EXISTS "Clients update own monthly draft or submit" ON public.clinic_monthly_check_ins;
CREATE POLICY "Clients update own monthly draft or submit" ON public.clinic_monthly_check_ins FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND status = 'draft') WITH CHECK (auth.uid() = user_id AND status IN ('draft', 'submitted'));

CREATE TABLE IF NOT EXISTS public.clinical_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  record_type text NOT NULL CHECK (record_type IN ('intake', 'monthly_check_in')),
  record_id uuid NOT NULL,
  reviewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  summary text NOT NULL DEFAULT '' CHECK (char_length(summary) <= 10000),
  safety_flags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.clinical_reviews TO authenticated;
GRANT ALL ON public.clinical_reviews TO service_role;
ALTER TABLE public.clinical_reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Clinical reviewers read reviews" ON public.clinical_reviews;
CREATE POLICY "Clinical reviewers read reviews" ON public.clinical_reviews FOR SELECT TO authenticated
  USING (client_id <> auth.uid() AND public.has_clinical_access(client_id));
DROP POLICY IF EXISTS "Clinical reviewers create reviews" ON public.clinical_reviews;
CREATE POLICY "Clinical reviewers create reviews" ON public.clinical_reviews FOR INSERT TO authenticated
  WITH CHECK (reviewer_id = auth.uid() AND client_id <> auth.uid() AND public.has_clinical_access(client_id));

CREATE TABLE IF NOT EXISTS public.clinical_audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  record_type text NOT NULL CHECK (record_type IN ('intake', 'monthly_check_in', 'review', 'document', 'plan')),
  record_id uuid,
  action text NOT NULL CHECK (char_length(action) <= 100),
  details jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.clinical_audit_events TO authenticated;
GRANT ALL ON public.clinical_audit_events TO service_role;
ALTER TABLE public.clinical_audit_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Clinical reviewers read audit events" ON public.clinical_audit_events;
CREATE POLICY "Clinical reviewers read audit events" ON public.clinical_audit_events FOR SELECT TO authenticated USING (public.has_clinical_access(client_id));
DROP POLICY IF EXISTS "Clinical reviewers create audit events" ON public.clinical_audit_events;
CREATE POLICY "Clinical reviewers create audit events" ON public.clinical_audit_events FOR INSERT TO authenticated
  WITH CHECK (actor_id = auth.uid() AND public.has_clinical_access(client_id));
DROP POLICY IF EXISTS "Clients audit own form submissions" ON public.clinical_audit_events;
CREATE POLICY "Clients audit own form submissions" ON public.clinical_audit_events FOR INSERT TO authenticated
  WITH CHECK (actor_id = auth.uid() AND client_id = auth.uid() AND action IN ('intake_submitted', 'check_in_submitted') AND public.has_area_access('clinic'::text));

------------------------------------------------------------------ client document policies (web 0009)

DROP POLICY IF EXISTS "Own documents read" ON public.client_documents;
CREATE POLICY "Own documents read" ON public.client_documents FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins manage documents" ON public.client_documents;
CREATE POLICY "Admins manage documents" ON public.client_documents FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Clinic approval gate" ON public.client_documents;
CREATE POLICY "Clinic approval gate" ON public.client_documents AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.has_area_access('clinic') OR public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_clinical_access(user_id))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) OR (public.has_area_access('clinic') AND auth.uid() = user_id AND public.valid_client_upload(kind, storage_path, user_id, file_name, uploaded_by)));
DROP POLICY IF EXISTS "Clients add own uploaded documents" ON public.client_documents;
CREATE POLICY "Clients add own uploaded documents" ON public.client_documents FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.valid_client_upload(kind, storage_path, user_id, file_name, uploaded_by));
DROP POLICY IF EXISTS "Practitioners read client uploads" ON public.client_documents;
CREATE POLICY "Practitioners read client uploads" ON public.client_documents FOR SELECT TO authenticated
  USING (kind LIKE 'client_upload:%' AND user_id <> auth.uid() AND public.has_clinical_access(user_id));

-- Client uploads accept photos as well as PDFs (web ClientUploads).
UPDATE storage.buckets
SET allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'], file_size_limit = 20971520
WHERE id = 'clinic-docs';

DROP POLICY IF EXISTS "App area file approval gate" ON storage.objects;
CREATE POLICY "App area file approval gate" ON storage.objects AS RESTRICTIVE FOR ALL TO authenticated USING (
  CASE WHEN bucket_id = 'clinic-docs' THEN public.clinic_approved() OR ((storage.foldername(name))[2] = 'uploads' AND CASE WHEN (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$' THEN public.has_clinical_access(((storage.foldername(name))[1])::uuid) ELSE false END)
       WHEN bucket_id IN ('weekly-photos', 'vision-board') THEN public.challenge_approved()
       ELSE true END
) WITH CHECK (
  CASE WHEN bucket_id = 'clinic-docs' THEN public.is_admin() OR (public.has_area_access('clinic') AND (storage.foldername(name))[1] = auth.uid()::text AND (storage.foldername(name))[2] = 'uploads')
       WHEN bucket_id IN ('weekly-photos', 'vision-board') THEN public.challenge_approved()
       ELSE true END
);
DROP POLICY IF EXISTS "Clients upload own clinic files" ON storage.objects;
CREATE POLICY "Clients upload own clinic files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'clinic-docs' AND (storage.foldername(name))[1] = auth.uid()::text AND (storage.foldername(name))[2] = 'uploads');
DROP POLICY IF EXISTS "Clients clean up own clinic uploads" ON storage.objects;
CREATE POLICY "Clients clean up own clinic uploads" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'clinic-docs' AND (storage.foldername(name))[1] = auth.uid()::text AND (storage.foldername(name))[2] = 'uploads');
DROP POLICY IF EXISTS "Assigned practitioners read clinic uploads" ON storage.objects;
CREATE POLICY "Assigned practitioners read clinic uploads" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'clinic-docs' AND (storage.foldername(name))[2] = 'uploads' AND CASE WHEN (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$' THEN public.has_clinical_access(((storage.foldername(name))[1])::uuid) ELSE false END);

------------------------------------------------------------------ care hub (web 0006, 0007)

CREATE TABLE IF NOT EXISTS public.treatment_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  version integer NOT NULL DEFAULT 1,
  title text NOT NULL DEFAULT 'Treatment plan',
  summary text NOT NULL DEFAULT '',
  goals text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_by uuid NOT NULL DEFAULT auth.uid(),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (client_id, version)
);
CREATE TABLE IF NOT EXISTS public.plan_supplements (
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
ALTER TABLE public.plan_supplements ADD COLUMN IF NOT EXISTS instructions text NOT NULL DEFAULT '';
ALTER TABLE public.plan_supplements ADD COLUMN IF NOT EXISTS ingredients text NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS public.lab_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  test_name text NOT NULL,
  value text NOT NULL,
  unit text NOT NULL DEFAULT '',
  reference_range text NOT NULL DEFAULT '',
  flag text NOT NULL DEFAULT 'normal' CHECK (flag IN ('low', 'normal', 'high')),
  taken_on date NOT NULL DEFAULT current_date,
  practitioner_note text NOT NULL DEFAULT '',
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.supplement_doses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  supplement_id uuid NOT NULL REFERENCES public.plan_supplements(id) ON DELETE CASCADE,
  taken_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (supplement_id, taken_on)
);
CREATE TABLE IF NOT EXISTS public.appointment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  preferred_time text NOT NULL,
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'declined', 'completed')),
  practitioner_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.clinic_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL DEFAULT auth.uid(),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.plan_habit_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.treatment_plans(id) ON DELETE CASCADE,
  habit_index integer NOT NULL CHECK (habit_index >= 0),
  completed_on date NOT NULL DEFAULT current_date,
  UNIQUE (client_id, plan_id, habit_index, completed_on)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.treatment_plans, public.plan_supplements, public.lab_results, public.supplement_doses, public.appointment_requests TO authenticated;
GRANT SELECT, INSERT ON public.clinic_messages TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.plan_habit_completions TO authenticated;
GRANT ALL ON public.treatment_plans, public.plan_supplements, public.lab_results, public.supplement_doses, public.appointment_requests, public.clinic_messages, public.plan_habit_completions TO service_role;
ALTER TABLE public.treatment_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_supplements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplement_doses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinic_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_habit_completions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Care team manages plans" ON public.treatment_plans;
CREATE POLICY "Care team manages plans" ON public.treatment_plans FOR ALL TO authenticated
  USING (public.has_clinical_access(client_id) AND client_id <> auth.uid()) WITH CHECK (public.has_clinical_access(client_id) AND client_id <> auth.uid());
DROP POLICY IF EXISTS "Clients read published plans" ON public.treatment_plans;
CREATE POLICY "Clients read published plans" ON public.treatment_plans FOR SELECT TO authenticated
  USING (client_id = auth.uid() AND status = 'published' AND public.has_area_access('clinic'));

DROP POLICY IF EXISTS "Care team manages supplements" ON public.plan_supplements;
CREATE POLICY "Care team manages supplements" ON public.plan_supplements FOR ALL TO authenticated
  USING (public.has_clinical_access(client_id) AND client_id <> auth.uid()) WITH CHECK (public.has_clinical_access(client_id) AND client_id <> auth.uid());
DROP POLICY IF EXISTS "Clients read published supplements" ON public.plan_supplements;
CREATE POLICY "Clients read published supplements" ON public.plan_supplements FOR SELECT TO authenticated
  USING (client_id = auth.uid() AND public.has_area_access('clinic') AND EXISTS (SELECT 1 FROM public.treatment_plans p WHERE p.id = plan_id AND p.status = 'published'));

DROP POLICY IF EXISTS "Care team manages results" ON public.lab_results;
CREATE POLICY "Care team manages results" ON public.lab_results FOR ALL TO authenticated
  USING (public.has_clinical_access(client_id) AND client_id <> auth.uid()) WITH CHECK (public.has_clinical_access(client_id) AND client_id <> auth.uid());
DROP POLICY IF EXISTS "Clients read own results" ON public.lab_results;
CREATE POLICY "Clients read own results" ON public.lab_results FOR SELECT TO authenticated USING (client_id = auth.uid() AND public.has_area_access('clinic'));

DROP POLICY IF EXISTS "Care team reads doses" ON public.supplement_doses;
CREATE POLICY "Care team reads doses" ON public.supplement_doses FOR SELECT TO authenticated USING (public.has_clinical_access(client_id) AND client_id <> auth.uid());
DROP POLICY IF EXISTS "Clients read own doses" ON public.supplement_doses;
CREATE POLICY "Clients read own doses" ON public.supplement_doses FOR SELECT TO authenticated USING (client_id = auth.uid() AND public.has_area_access('clinic'));
DROP POLICY IF EXISTS "Clients log own doses" ON public.supplement_doses;
CREATE POLICY "Clients log own doses" ON public.supplement_doses FOR INSERT TO authenticated
  WITH CHECK (client_id = auth.uid() AND public.has_area_access('clinic') AND EXISTS (SELECT 1 FROM public.plan_supplements s WHERE s.id = supplement_id AND s.client_id = auth.uid()));
DROP POLICY IF EXISTS "Clients remove own doses" ON public.supplement_doses;
CREATE POLICY "Clients remove own doses" ON public.supplement_doses FOR DELETE TO authenticated USING (client_id = auth.uid() AND public.has_area_access('clinic'));

DROP POLICY IF EXISTS "Care team manages appointments" ON public.appointment_requests;
CREATE POLICY "Care team manages appointments" ON public.appointment_requests FOR ALL TO authenticated
  USING (public.has_clinical_access(client_id) AND client_id <> auth.uid()) WITH CHECK (public.has_clinical_access(client_id) AND client_id <> auth.uid());
DROP POLICY IF EXISTS "Clients read own appointments" ON public.appointment_requests;
CREATE POLICY "Clients read own appointments" ON public.appointment_requests FOR SELECT TO authenticated USING (client_id = auth.uid() AND public.has_area_access('clinic'));
DROP POLICY IF EXISTS "Clients request appointments" ON public.appointment_requests;
CREATE POLICY "Clients request appointments" ON public.appointment_requests FOR INSERT TO authenticated
  WITH CHECK (client_id = auth.uid() AND status = 'requested' AND practitioner_note = '' AND public.has_area_access('clinic'));

DROP POLICY IF EXISTS "Care team reads messages" ON public.clinic_messages;
CREATE POLICY "Care team reads messages" ON public.clinic_messages FOR SELECT TO authenticated USING (public.has_clinical_access(client_id) AND client_id <> auth.uid());
DROP POLICY IF EXISTS "Care team sends messages" ON public.clinic_messages;
CREATE POLICY "Care team sends messages" ON public.clinic_messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND public.has_clinical_access(client_id) AND client_id <> auth.uid());
DROP POLICY IF EXISTS "Clients read own messages" ON public.clinic_messages;
CREATE POLICY "Clients read own messages" ON public.clinic_messages FOR SELECT TO authenticated USING (client_id = auth.uid() AND public.has_area_access('clinic'));
DROP POLICY IF EXISTS "Clients send own messages" ON public.clinic_messages;
CREATE POLICY "Clients send own messages" ON public.clinic_messages FOR INSERT TO authenticated
  WITH CHECK (client_id = auth.uid() AND sender_id = auth.uid() AND public.has_area_access('clinic'));

DROP POLICY IF EXISTS "Clients read own habit completion" ON public.plan_habit_completions;
CREATE POLICY "Clients read own habit completion" ON public.plan_habit_completions FOR SELECT TO authenticated USING (client_id = auth.uid() AND public.has_area_access('clinic'));
DROP POLICY IF EXISTS "Clients complete published plan habits" ON public.plan_habit_completions;
CREATE POLICY "Clients complete published plan habits" ON public.plan_habit_completions FOR INSERT TO authenticated
  WITH CHECK (client_id = auth.uid() AND public.has_area_access('clinic') AND EXISTS (SELECT 1 FROM public.treatment_plans p WHERE p.id = plan_id AND p.client_id = auth.uid() AND p.status = 'published' AND habit_index < cardinality(p.goals)));
DROP POLICY IF EXISTS "Clients undo own habit completion" ON public.plan_habit_completions;
CREATE POLICY "Clients undo own habit completion" ON public.plan_habit_completions FOR DELETE TO authenticated USING (client_id = auth.uid() AND public.has_area_access('clinic'));
DROP POLICY IF EXISTS "Care team reads habit completion" ON public.plan_habit_completions;
CREATE POLICY "Care team reads habit completion" ON public.plan_habit_completions FOR SELECT TO authenticated USING (client_id <> auth.uid() AND public.has_clinical_access(client_id));

DROP TRIGGER IF EXISTS treatment_plans_updated ON public.treatment_plans;
CREATE TRIGGER treatment_plans_updated BEFORE UPDATE ON public.treatment_plans FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS appointment_requests_updated ON public.appointment_requests;
CREATE TRIGGER appointment_requests_updated BEFORE UPDATE ON public.appointment_requests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

------------------------------------------------------------------ monthly availability and reminders (web 0008)

CREATE TABLE IF NOT EXISTS public.reminder_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  daily_enabled boolean NOT NULL DEFAULT false,
  reminder_time text NOT NULL DEFAULT '20:00' CHECK (reminder_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  time_zone text NOT NULL DEFAULT 'Australia/Sydney' CHECK (length(time_zone) BETWEEN 1 AND 100),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reminder_preferences TO authenticated;
GRANT ALL ON public.reminder_preferences TO service_role;
ALTER TABLE public.reminder_preferences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members manage own reminders" ON public.reminder_preferences;
CREATE POLICY "Members manage own reminders" ON public.reminder_preferences FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP TRIGGER IF EXISTS reminder_preferences_updated ON public.reminder_preferences;
CREATE TRIGGER reminder_preferences_updated BEFORE UPDATE ON public.reminder_preferences FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.clinic_next_check_in_date(_user_id uuid) RETURNS date
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT ((max(submitted_at) AT TIME ZONE 'Australia/Sydney') + interval '1 month')::date FROM (
    SELECT submitted_at FROM public.clinic_intakes WHERE user_id = _user_id AND status = 'submitted'
    UNION ALL SELECT submitted_at FROM public.clinic_monthly_check_ins WHERE user_id = _user_id AND status = 'submitted'
  ) submissions WHERE EXISTS (SELECT 1 FROM public.clinic_intakes WHERE user_id = _user_id AND status = 'submitted');
$$;
REVOKE ALL ON FUNCTION public.clinic_next_check_in_date(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.clinic_next_check_in_date(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.get_my_clinic_form_status() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE due date;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_area_access('clinic') THEN RAISE EXCEPTION 'Clinic approval required'; END IF;
  due := public.clinic_next_check_in_date(auth.uid());
  RETURN jsonb_build_object('intakeSubmitted', due IS NOT NULL, 'nextCheckInDate', due, 'checkInOpen', due IS NOT NULL AND due <= (now() AT TIME ZONE 'Australia/Sydney')::date);
END; $$;
REVOKE ALL ON FUNCTION public.get_my_clinic_form_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_clinic_form_status() TO authenticated;

CREATE OR REPLACE FUNCTION public.enforce_clinical_form_submission() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE due date; today date := (now() AT TIME ZONE 'Australia/Sydney')::date;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status = 'submitted' THEN RAISE EXCEPTION 'Submitted forms cannot be changed'; END IF;
  IF TG_TABLE_NAME = 'clinic_monthly_check_ins' THEN
    due := public.clinic_next_check_in_date(NEW.user_id);
    IF due IS NULL OR today < due THEN RAISE EXCEPTION 'Your next check-in is not available yet'; END IF;
    IF NEW.reporting_month < date_trunc('month', due)::date OR NEW.reporting_month > date_trunc('month', today)::date THEN RAISE EXCEPTION 'Invalid reporting month'; END IF;
  END IF;
  IF NEW.status = 'submitted' THEN NEW.submitted_at := now(); END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS intake_submission_lock ON public.clinic_intakes;
CREATE TRIGGER intake_submission_lock BEFORE INSERT OR UPDATE ON public.clinic_intakes FOR EACH ROW EXECUTE FUNCTION public.enforce_clinical_form_submission();
DROP TRIGGER IF EXISTS check_in_submission_lock ON public.clinic_monthly_check_ins;
CREATE TRIGGER check_in_submission_lock BEFORE INSERT OR UPDATE ON public.clinic_monthly_check_ins FOR EACH ROW EXECUTE FUNCTION public.enforce_clinical_form_submission();

------------------------------------------------------------------ PDF Library (web 0010, 0011, 0012)

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('clinic-library', 'clinic-library', false, 20971520, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.clinic_library_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  file_name text NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 255),
  storage_path text NOT NULL UNIQUE CHECK (storage_path = id::text || '/document.pdf'),
  uploaded_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.clinic_library_documents ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500);
GRANT SELECT, INSERT, DELETE ON public.clinic_library_documents TO authenticated;
GRANT UPDATE (title, description) ON public.clinic_library_documents TO authenticated;
GRANT ALL ON public.clinic_library_documents TO service_role;
ALTER TABLE public.clinic_library_documents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS library_read ON public.clinic_library_documents;
CREATE POLICY library_read ON public.clinic_library_documents FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin') OR public.has_area_access('clinic'));
DROP POLICY IF EXISTS library_insert ON public.clinic_library_documents;
CREATE POLICY library_insert ON public.clinic_library_documents FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin') AND uploaded_by = auth.uid());
DROP POLICY IF EXISTS library_delete ON public.clinic_library_documents;
CREATE POLICY library_delete ON public.clinic_library_documents FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins rename library documents" ON public.clinic_library_documents;
CREATE POLICY "Admins rename library documents" ON public.clinic_library_documents FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) AND char_length(btrim(title)) BETWEEN 1 AND 160);
DROP POLICY IF EXISTS library_storage_read ON storage.objects;
CREATE POLICY library_storage_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'clinic-library' AND (public.has_role(auth.uid(), 'admin') OR (public.has_area_access('clinic') AND EXISTS (SELECT 1 FROM public.clinic_library_documents d WHERE d.storage_path = name))));
DROP POLICY IF EXISTS library_storage_insert ON storage.objects;
CREATE POLICY library_storage_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'clinic-library' AND public.has_role(auth.uid(), 'admin') AND name ~ '^[0-9a-f-]{36}/document[.]pdf$');
DROP POLICY IF EXISTS library_storage_delete ON storage.objects;
CREATE POLICY library_storage_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'clinic-library' AND public.has_role(auth.uid(), 'admin'));

------------------------------------------------------------------ custom Clinic habits (web 0013, 0014)

CREATE TABLE IF NOT EXISTS public.clinic_custom_habits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 160),
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, client_id)
);
GRANT SELECT, INSERT, DELETE ON public.clinic_custom_habits TO authenticated;
GRANT UPDATE (title) ON public.clinic_custom_habits TO authenticated;
GRANT ALL ON public.clinic_custom_habits TO service_role;
ALTER TABLE public.clinic_custom_habits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS custom_habits_read ON public.clinic_custom_habits;
CREATE POLICY custom_habits_read ON public.clinic_custom_habits FOR SELECT TO authenticated
  USING ((client_id = auth.uid() AND public.has_area_access('clinic')) OR (client_id <> auth.uid() AND public.has_clinical_access(client_id)));
DROP POLICY IF EXISTS custom_habits_add ON public.clinic_custom_habits;
CREATE POLICY custom_habits_add ON public.clinic_custom_habits FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid() AND ((client_id = auth.uid() AND public.has_area_access('clinic')) OR (client_id <> auth.uid() AND public.has_clinical_access(client_id))));
DROP POLICY IF EXISTS custom_habits_edit ON public.clinic_custom_habits;
CREATE POLICY custom_habits_edit ON public.clinic_custom_habits FOR UPDATE TO authenticated
  USING ((client_id = auth.uid() AND public.has_area_access('clinic')) OR (client_id <> auth.uid() AND public.has_clinical_access(client_id)))
  WITH CHECK ((client_id = auth.uid() AND public.has_area_access('clinic')) OR (client_id <> auth.uid() AND public.has_clinical_access(client_id)));
DROP POLICY IF EXISTS custom_habits_remove ON public.clinic_custom_habits;
CREATE POLICY custom_habits_remove ON public.clinic_custom_habits FOR DELETE TO authenticated
  USING ((client_id = auth.uid() AND public.has_area_access('clinic')) OR (client_id <> auth.uid() AND public.has_clinical_access(client_id)));
CREATE INDEX IF NOT EXISTS clinic_custom_habits_client ON public.clinic_custom_habits(client_id);

CREATE TABLE IF NOT EXISTS public.clinic_custom_habit_completions (
  habit_id uuid NOT NULL,
  client_id uuid NOT NULL,
  completed_on date NOT NULL,
  PRIMARY KEY (habit_id, completed_on),
  FOREIGN KEY (habit_id, client_id) REFERENCES public.clinic_custom_habits(id, client_id) ON DELETE CASCADE
);
GRANT SELECT, INSERT, DELETE ON public.clinic_custom_habit_completions TO authenticated;
GRANT ALL ON public.clinic_custom_habit_completions TO service_role;
ALTER TABLE public.clinic_custom_habit_completions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS custom_habit_ticks_read ON public.clinic_custom_habit_completions;
CREATE POLICY custom_habit_ticks_read ON public.clinic_custom_habit_completions FOR SELECT TO authenticated
  USING ((client_id = auth.uid() AND public.has_area_access('clinic')) OR (client_id <> auth.uid() AND public.has_clinical_access(client_id)));
DROP POLICY IF EXISTS custom_habit_ticks_add ON public.clinic_custom_habit_completions;
CREATE POLICY custom_habit_ticks_add ON public.clinic_custom_habit_completions FOR INSERT TO authenticated
  WITH CHECK (client_id = auth.uid() AND public.has_area_access('clinic'));
DROP POLICY IF EXISTS custom_habit_ticks_remove ON public.clinic_custom_habit_completions;
CREATE POLICY custom_habit_ticks_remove ON public.clinic_custom_habit_completions FOR DELETE TO authenticated
  USING (client_id = auth.uid() AND public.has_area_access('clinic'));
CREATE INDEX IF NOT EXISTS clinic_custom_habit_ticks_client ON public.clinic_custom_habit_completions(client_id, completed_on);
