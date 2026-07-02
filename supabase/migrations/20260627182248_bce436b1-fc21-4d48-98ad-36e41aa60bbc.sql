
CREATE TABLE public.menu_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT NOT NULL,
  url TEXT NOT NULL,
  ordem INTEGER NOT NULL DEFAULT 0,
  icone TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  nova_aba BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.menu_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.menu_items TO authenticated;
GRANT ALL ON public.menu_items TO service_role;

ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Menu items are viewable by everyone"
  ON public.menu_items FOR SELECT
  USING (true);

CREATE POLICY "Anyone can manage menu items"
  ON public.menu_items FOR ALL
  USING (true) WITH CHECK (true);

CREATE TRIGGER update_menu_items_updated_at
  BEFORE UPDATE ON public.menu_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.menu_items (nome, url, ordem, ativo, nova_aba) VALUES
  ('Buquês',    '/categoria/buques',   1, true, false),
  ('Arranjos',  '/categoria/arranjos', 2, true, false),
  ('Cestas',    '/categoria/cestas',   3, true, false),
  ('Ocasiões',  '/categoria/ocasioes', 4, true, false),
  ('Sobre',     '/sobre',              5, true, false),
  ('Contato',   '/contato',            6, true, false);
