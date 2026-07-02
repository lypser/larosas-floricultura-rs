-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Anyone can read site settings" ON public.site_settings;
DROP POLICY IF EXISTS "Admin can update site settings" ON public.site_settings;
DROP POLICY IF EXISTS "Admin can insert site settings" ON public.site_settings;

-- Grant permissions to public roles
GRANT SELECT, INSERT, UPDATE ON public.site_settings TO anon, authenticated, service_role;

-- Enable RLS (already enabled likely, but ensuring)
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Anyone can read site settings" ON public.site_settings
FOR SELECT USING (true);

CREATE POLICY "Anyone can insert site settings" ON public.site_settings
FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update site settings" ON public.site_settings
FOR UPDATE USING (true) WITH CHECK (true);
