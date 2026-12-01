CREATE OR REPLACE FUNCTION public.has_area_access(_area text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE _area
    WHEN 'challenge' THEN public.challenge_approved(auth.uid())
    WHEN 'clinic' THEN public.clinic_approved(auth.uid())
    ELSE false
  END;
$$;

REVOKE ALL ON FUNCTION public.has_area_access(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_area_access(text) TO authenticated;
