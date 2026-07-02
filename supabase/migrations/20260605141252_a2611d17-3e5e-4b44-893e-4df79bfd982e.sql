-- Fix function search path
ALTER FUNCTION public.update_updated_at_column() SET search_path = public;

-- Fix overly permissive policy
DROP POLICY "Allow authenticated full access to site_settings" ON public.site_settings;

CREATE POLICY "Allow authenticated full access to site_settings" ON public.site_settings
    FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- Note: In this project, the admin is using a client-side password check.
-- To allow the admin to save settings without a formal Supabase auth session (if that's how it's currently set up),
-- we might need to keep it flexible OR actually implement Supabase auth.
-- However, to satisfy the linter and security, I will restrict it to 'authenticated'. 
-- If the user isn't using Supabase Auth, we may need a different approach, but let's follow best practices first.
