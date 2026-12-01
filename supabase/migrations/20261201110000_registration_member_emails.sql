CREATE OR REPLACE FUNCTION public.list_registration_members()
RETURNS TABLE (id uuid, display_name text, email text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT COALESCE(public.has_role(auth.uid(), 'admin'::public.app_role), false) THEN
    RAISE EXCEPTION 'Administrator access is required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT profile.id, profile.display_name::text, account.email::text
  FROM public.profiles AS profile
  LEFT JOIN auth.users AS account ON account.id = profile.id
  ORDER BY profile.created_at DESC, profile.id;
END;
$$;

REVOKE ALL ON FUNCTION public.list_registration_members() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_registration_members() TO authenticated;
NOTIFY pgrst, 'reload schema';
