
CREATE TABLE public.product_price_history (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_slug text NOT NULL,
  product_name text,
  old_price numeric NOT NULL,
  new_price numeric NOT NULL,
  changed_by text NOT NULL DEFAULT 'admin',
  change_type text NOT NULL DEFAULT 'manual',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.product_price_history TO anon;
GRANT SELECT, INSERT ON public.product_price_history TO authenticated;
GRANT ALL ON public.product_price_history TO service_role;

ALTER TABLE public.product_price_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view price history"
  ON public.product_price_history FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert price history"
  ON public.product_price_history FOR INSERT
  WITH CHECK (true);

CREATE INDEX idx_price_history_product_slug ON public.product_price_history(product_slug);
CREATE INDEX idx_price_history_created_at ON public.product_price_history(created_at DESC);
