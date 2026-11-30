CREATE TABLE public.clinic_library_documents (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
 file_name text NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 255),
 storage_path text NOT NULL UNIQUE CHECK (storage_path = id::text || '/document.pdf'),
 uploaded_by uuid NOT NULL DEFAULT auth.uid(),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.clinic_library_documents TO authenticated;
GRANT ALL ON public.clinic_library_documents TO service_role;
ALTER TABLE public.clinic_library_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY library_read ON public.clinic_library_documents FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin') OR public.has_area_access('clinic'));
CREATE POLICY library_insert ON public.clinic_library_documents FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin') AND uploaded_by = auth.uid());
CREATE POLICY library_delete ON public.clinic_library_documents FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY library_storage_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'clinic-library' AND (public.has_role(auth.uid(), 'admin') OR (public.has_area_access('clinic') AND EXISTS (SELECT 1 FROM public.clinic_library_documents d WHERE d.storage_path = name))));
CREATE POLICY library_storage_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'clinic-library' AND public.has_role(auth.uid(), 'admin') AND name ~ '^[0-9a-f-]{36}/document[.]pdf$');
CREATE POLICY library_storage_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'clinic-library' AND public.has_role(auth.uid(), 'admin'));