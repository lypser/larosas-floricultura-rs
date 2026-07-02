-- Criação da enum para tamanhos
DO $$ BEGIN
    CREATE TYPE product_size AS ENUM ('P', 'M', 'G');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Tabela de Categorias
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Tabela de Produtos
CREATE TABLE IF NOT EXISTS public.products (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    category_slug TEXT NOT NULL REFERENCES public.categories(slug) ON UPDATE CASCADE,
    occasions TEXT[] NOT NULL DEFAULT '{}',
    image TEXT,
    short_description TEXT,
    long_description TEXT,
    includes TEXT[] NOT NULL DEFAULT '{}',
    size product_size NOT NULL DEFAULT 'M',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Grants
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT ALL ON public.categories TO service_role;
GRANT INSERT, UPDATE, DELETE ON public.categories TO authenticated;

GRANT SELECT ON public.products TO anon, authenticated;
GRANT ALL ON public.products TO service_role;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;

-- Enable RLS
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Policies for Categories
CREATE POLICY "Categories are viewable by everyone" ON public.categories
    FOR SELECT USING (true);

CREATE POLICY "Categories are editable by authenticated users" ON public.categories
    FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- Policies for Products
CREATE POLICY "Products are viewable by everyone" ON public.products
    FOR SELECT USING (true);

CREATE POLICY "Products are editable by authenticated users" ON public.products
    FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_categories_updated_at
    BEFORE UPDATE ON public.categories
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_products_updated_at
    BEFORE UPDATE ON public.products
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Inserção de dados iniciais
INSERT INTO public.categories (slug, name, description) VALUES
('buques', 'Buquês', 'Buquês de rosas e flores selecionadas, montados à mão no dia da entrega.'),
('arranjos', 'Arranjos', 'Arranjos florais para mesa, escritório e ambientes especiais.'),
('cestas', 'Cestas', 'Cestas de café da manhã, chocolates e combinações com flores.'),
('ocasioes', 'Ocasiões', 'Sugestões para aniversário, namoro, nascimento, condolências e mais.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (slug, name, price, category_slug, occasions, image, short_description, long_description, includes, size) VALUES
('buque-tradicional-6-rosas', 'Buquê tradicional 6 rosas', 120, 'buques', '{"namoro", "aniversario"}', '/images/products/buque-6-rosas.jpg', 'Seis rosas vermelhas frescas, papel kraft e laço de cetim.', 'Buquê clássico com seis rosas vermelhas de primeira linha, mosquitinhos e folhagem fresca. Embalagem em papel kraft com laço de cetim na cor de sua escolha.', '{"6 rosas vermelhas", "Mosquitinhos", "Folhagem", "Cartão com mensagem"}', 'P'),
('buque-tradicional-12-rosas', 'Buquê tradicional 12 rosas', 240, 'buques', '{"namoro", "aniversario", "pedido"}', '/images/products/buque-12-rosas.jpg', 'Doze rosas vermelhas — o presente mais pedido.', 'O clássico atemporal: doze rosas colombianas selecionadas, com mosquitinhos e folhagem. Embalagem premium em papel craft com fita de cetim.', '{"12 rosas vermelhas", "Mosquitinhos", "Folhagem fresca", "Cartão com mensagem"}', 'M'),
('buque-tradicional-24-rosas', 'Buquê tradicional 24 rosas', 480, 'buques', '{"pedido", "aniversario", "casamento"}', '/images/products/buque-24-rosas.jpg', 'Vinte e quatro rosas para um gesto inesquecível.', 'Buquê grande com 24 rosas vermelhas de haste longa, montagem em formato dome com mosquitinhos e folhagem nobre.', '{"24 rosas vermelhas", "Mosquitinhos", "Folhagem", "Cartão com mensagem"}', 'G'),
('buque-3-rosas-ferrero', 'Buquê 3 rosas com Ferrero', 79, 'buques', '{"namoro", "carinho"}', '/images/products/buque-3-ferrero.jpg', 'Três rosas vermelhas e três Ferrero Rocher.', 'Combinação perfeita entre flor e chocolate: três rosas vermelhas e três Ferrero Rocher embalados juntos.', '{"3 rosas vermelhas", "3 Ferrero Rocher", "Cartão com mensagem"}', 'P'),
('buque-3-rosas', 'Buquê 3 rosas', 59, 'buques', '{"carinho", "namoro"}', '/images/products/buque-3-rosas.jpg', 'Três rosas vermelhas, simples e marcante.', 'Buquê delicado com três rosas vermelhas, mosquitinhos e folhagem.', '{"3 rosas vermelhas", "Mosquitinhos", "Cartão"}', 'P'),
('arranjo-girassois', 'Arranjo de Girassóis', 180, 'arranjos', '{"aniversario", "boas-vindas"}', '/images/products/arranjo-girassois.jpg', 'Girassóis frescos em base rústica de madeira.', 'Arranjo radiante com girassóis frescos, folhagem nobre e base rústica de madeira — ideal para iluminar qualquer ambiente.', '{"5 girassóis", "Folhagem nobre", "Base de madeira"}', 'M'),
('arranjo-flores-mistas', 'Arranjo de Flores Mistas', 220, 'arranjos', '{"aniversario", "agradecimento"}', '/images/products/arranjo-mistas.jpg', 'Mix colorido de rosas, gérberas e crisântemos.', 'Arranjo colorido montado em base de cerâmica branca, com rosas, gérberas, crisântemos e folhagem variada.', '{"Mix de flores da estação", "Base de cerâmica", "Cartão"}', 'M'),
('cesta-cafe-da-manha-classica', 'Cesta Café da Manhã Clássica', 260, 'cestas', '{"aniversario", "namoro", "boas-vindas"}', '/images/products/cesta-cafe.jpg', 'Pães, frios, frutas, sucos e flores frescas.', 'Cesta completa com pães artesanais, frios, geleia, frutas da estação, sucos, café e um mini buquê de flores frescas.', '{"Pães artesanais", "Frios e geleias", "Frutas da estação", "Sucos e café", "Mini buquê"}', 'G'),
('cesta-chocolates-premium', 'Cesta Chocolates Premium', 320, 'cestas', '{"namoro", "agradecimento"}', '/images/products/cesta-chocolates.jpg', 'Seleção de chocolates finos e flores.', 'Cesta com chocolates finos importados, trufas artesanais e um buquê de rosas pequenas.', '{"Chocolates importados", "Trufas artesanais", "Mini buquê"}', 'G'),
('buque-rosas-coloridas', 'Buquê Rosas Coloridas', 200, 'buques', '{"aniversario", "agradecimento", "amizade"}', '/images/products/buque-coloridas.jpg', 'Doze rosas em tons mistos — alegria pura.', 'Buquê com 12 rosas em tons mistos (rosa, amarelo, laranja, branco), mosquitinhos e folhagem.', '{"12 rosas coloridas", "Mosquitinhos", "Cartão"}', 'M')
ON CONFLICT (slug) DO NOTHING;
