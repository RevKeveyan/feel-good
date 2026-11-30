CREATE TABLE public.reminder_preferences (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 daily_enabled boolean NOT NULL DEFAULT false,
 reminder_time text NOT NULL DEFAULT '20:00' CHECK (reminder_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
 time_zone text NOT NULL DEFAULT 'Australia/Sydney' CHECK (length(time_zone) BETWEEN 1 AND 100),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reminder_preferences TO authenticated;
GRANT ALL ON public.reminder_preferences TO service_role;
ALTER TABLE public.reminder_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members manage own reminders" ON public.reminder_preferences FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER reminder_preferences_updated BEFORE UPDATE ON public.reminder_preferences FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.clinic_next_check_in_date(_user_id uuid) RETURNS date LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT ((max(submitted_at) AT TIME ZONE 'Australia/Sydney') + interval '1 month')::date FROM (
 SELECT submitted_at FROM public.clinic_intakes WHERE user_id = _user_id AND status = 'submitted'
 UNION ALL SELECT submitted_at FROM public.clinic_monthly_check_ins WHERE user_id = _user_id AND status = 'submitted'
 ) submissions WHERE EXISTS (SELECT 1 FROM public.clinic_intakes WHERE user_id = _user_id AND status = 'submitted');
$$;
REVOKE ALL ON FUNCTION public.clinic_next_check_in_date(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.clinic_next_check_in_date(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.get_my_clinic_form_status() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE due date;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_area_access('clinic') THEN RAISE EXCEPTION 'Clinic approval required'; END IF;
 due := public.clinic_next_check_in_date(auth.uid());
 RETURN jsonb_build_object('intakeSubmitted', due IS NOT NULL, 'nextCheckInDate', due, 'checkInOpen', due IS NOT NULL AND due <= (now() AT TIME ZONE 'Australia/Sydney')::date);
END; $$;
REVOKE ALL ON FUNCTION public.get_my_clinic_form_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_clinic_form_status() TO authenticated;

CREATE OR REPLACE FUNCTION public.enforce_clinical_form_submission() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
CREATE TRIGGER intake_submission_lock BEFORE INSERT OR UPDATE ON public.clinic_intakes FOR EACH ROW EXECUTE FUNCTION public.enforce_clinical_form_submission();
CREATE TRIGGER check_in_submission_lock BEFORE INSERT OR UPDATE ON public.clinic_monthly_check_ins FOR EACH ROW EXECUTE FUNCTION public.enforce_clinical_form_submission();