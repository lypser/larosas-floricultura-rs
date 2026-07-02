
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS image text,
  ADD COLUMN IF NOT EXISTS ordem integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ativa boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS seo_title text,
  ADD COLUMN IF NOT EXISTS seo_description text;

-- Initialize ordem from current row order for existing rows that share default 0
WITH ranked AS (
  SELECT slug, ROW_NUMBER() OVER (ORDER BY created_at) AS rn FROM public.categories
)
UPDATE public.categories c SET ordem = r.rn FROM ranked r WHERE c.slug = r.slug AND c.ordem = 0;
