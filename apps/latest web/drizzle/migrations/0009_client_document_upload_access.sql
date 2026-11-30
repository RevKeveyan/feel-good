ALTER TABLE public.client_documents DROP CONSTRAINT client_documents_kind_check;
ALTER TABLE public.client_documents ADD CONSTRAINT client_documents_kind_check CHECK (kind IN ('pathology', 'treatment_plan', 'personalised_pod') OR kind ~ '^client_upload:[0-9a-f-]{36}$');
CREATE OR REPLACE FUNCTION public.valid_client_upload(_kind text, _path text, _user_id uuid, _file_name text, _uploaded_by uuid) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
 SELECT _kind ~ '^client_upload:[0-9a-f-]{36}$' AND _path LIKE _user_id::text || '/uploads/%' AND _uploaded_by = _user_id AND char_length(_file_name) BETWEEN 1 AND 255;
$$;
DROP POLICY "Clinic approval gate" ON public.client_documents;
CREATE POLICY "Clinic approval gate" ON public.client_documents AS RESTRICTIVE FOR ALL TO authenticated USING (public.has_area_access('clinic') OR public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_clinical_access(user_id)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) OR (public.has_area_access('clinic') AND auth.uid() = user_id AND public.valid_client_upload(kind, storage_path, user_id, file_name, uploaded_by)));
CREATE POLICY "Clients add own uploaded documents" ON public.client_documents FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND public.valid_client_upload(kind, storage_path, user_id, file_name, uploaded_by));
CREATE POLICY "Practitioners read client uploads" ON public.client_documents FOR SELECT TO authenticated USING (kind LIKE 'client_upload:%' AND user_id <> auth.uid() AND public.has_clinical_access(user_id));
DROP POLICY "App area file approval gate" ON storage.objects;
CREATE POLICY "App area file approval gate" ON storage.objects AS RESTRICTIVE FOR ALL TO authenticated USING (
 CASE WHEN bucket_id = 'clinic-docs' THEN public.has_area_access('clinic') OR public.has_role(auth.uid(), 'admin'::public.app_role) OR ((storage.foldername(name))[2] = 'uploads' AND CASE WHEN (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$' THEN public.has_clinical_access(((storage.foldername(name))[1])::uuid) ELSE false END)
 WHEN bucket_id IN ('weekly-photos','vision-board') THEN public.has_area_access('challenge') ELSE true END
) WITH CHECK (
 CASE WHEN bucket_id = 'clinic-docs' THEN public.has_role(auth.uid(), 'admin'::public.app_role) OR (public.has_area_access('clinic') AND (storage.foldername(name))[1] = auth.uid()::text AND (storage.foldername(name))[2] = 'uploads')
 WHEN bucket_id IN ('weekly-photos','vision-board') THEN public.has_area_access('challenge') ELSE true END
);
CREATE POLICY "Clients upload own clinic files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'clinic-docs' AND (storage.foldername(name))[1] = auth.uid()::text AND (storage.foldername(name))[2] = 'uploads');
CREATE POLICY "Clients clean up own clinic uploads" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'clinic-docs' AND (storage.foldername(name))[1] = auth.uid()::text AND (storage.foldername(name))[2] = 'uploads');
CREATE POLICY "Assigned practitioners read clinic uploads" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'clinic-docs' AND (storage.foldername(name))[2] = 'uploads' AND CASE WHEN (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$' THEN public.has_clinical_access(((storage.foldername(name))[1])::uuid) ELSE false END);