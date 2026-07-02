
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS show_in_menu boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS show_in_home boolean NOT NULL DEFAULT false;

-- Backfill show_in_menu: qualquer categoria que já esteja referenciada no menu
UPDATE public.categories c
SET show_in_menu = true
WHERE EXISTS (
  SELECT 1 FROM public.menu_items m
  WHERE m.ativo = true
    AND (m.url = '/categoria/' || c.slug OR m.url = '/categoria/' || c.slug || '/')
);

-- Backfill show_in_home: manter as três categorias que hoje aparecem na home
UPDATE public.categories
SET show_in_home = true
WHERE slug IN ('buques', 'arranjos', 'cestas');

-- Remover de menu_items as linhas que apenas duplicavam categorias
DELETE FROM public.menu_items m
WHERE EXISTS (
  SELECT 1 FROM public.categories c
  WHERE m.url = '/categoria/' || c.slug OR m.url = '/categoria/' || c.slug || '/'
);
