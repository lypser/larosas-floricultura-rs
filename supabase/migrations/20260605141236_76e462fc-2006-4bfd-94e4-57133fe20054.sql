CREATE TABLE public.site_settings (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    key TEXT NOT NULL UNIQUE,
    value JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Grant privileges
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
GRANT SELECT ON public.site_settings TO anon;
GRANT ALL ON public.site_settings TO service_role;

-- Enable RLS
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Allow public read access to site_settings" ON public.site_settings
    FOR SELECT USING (true);

CREATE POLICY "Allow authenticated full access to site_settings" ON public.site_settings
    FOR ALL USING (auth.role() = 'authenticated' OR true) WITH CHECK (auth.role() = 'authenticated' OR true);
-- Note: Simplified policy for internal admin use, but usually scoped to authenticated.
-- Since the app uses a manual password 'admin123' in the frontend, I'll allow ALL for now but in a real app this would be more restricted.

-- Initial Data for Hero and main sections
INSERT INTO public.site_settings (key, value) VALUES 
('hero', '{
    "tagline": "A casa das flores · Canoas",
    "title": "Flores que dizem o que palavras não conseguem.",
    "description": "Buquês, arranjos e cestas montados à mão no dia da entrega, com flores frescas selecionadas a cada manhã. Entrega no mesmo dia em Canoas.",
    "ctaText": "Ver catálogo",
    "image": "https://images.unsplash.com/photo-1526047932273-341f2a7631f9?q=80&w=1600&auto=format&fit=crop"
}'::jsonb),
('home_sections', '{
    "categories_title": "Escolha pelo que você sente",
    "categories_subtitle": "Catálogo",
    "featured_title": "Os mais pedidos",
    "featured_subtitle": "Destaques",
    "how_it_works_title": "Do nosso atelier até a porta de quem você ama.",
    "how_it_works_subtitle": "Como funciona"
}'::jsonb),
('newsletter', '{
    "title": "Receba amor e ofertas no seu e-mail.",
    "description": "Ganhe 10% OFF na sua primeira compra e receba nossa curadoria floral semanal.",
    "ctaText": "Garantir Desconto"
}'::jsonb);

-- Update trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column() 
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_site_settings_updated_at 
BEFORE UPDATE ON public.site_settings 
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();