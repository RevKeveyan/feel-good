DROP POLICY "Clinical reviewers read reviews" ON public.clinical_reviews;
CREATE POLICY "Clinical reviewers read reviews"
ON public.clinical_reviews FOR SELECT TO authenticated
USING (client_id <> auth.uid() AND public.has_clinical_access(client_id));

DROP POLICY "Clinical reviewers create reviews" ON public.clinical_reviews;
CREATE POLICY "Clinical reviewers create reviews"
ON public.clinical_reviews FOR INSERT TO authenticated
WITH CHECK (reviewer_id = auth.uid() AND client_id <> auth.uid() AND public.has_clinical_access(client_id));