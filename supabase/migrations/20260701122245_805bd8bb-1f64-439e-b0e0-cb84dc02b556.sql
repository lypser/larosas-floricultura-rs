DROP POLICY IF EXISTS "Categories can be managed by admin panel" ON public.categories;
CREATE POLICY "Categories can be managed by admin panel"
ON public.categories
FOR ALL
TO anon, authenticated
USING (auth.role() IN ('anon', 'authenticated'))
WITH CHECK (auth.role() IN ('anon', 'authenticated'));