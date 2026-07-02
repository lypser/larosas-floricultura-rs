DROP POLICY IF EXISTS "Categories are editable by authenticated users" ON public.categories;
DROP POLICY IF EXISTS "Categories can be managed by admin panel" ON public.categories;
CREATE POLICY "Categories can be managed by admin panel"
ON public.categories
FOR ALL
TO anon, authenticated
USING (true)
WITH CHECK (true);