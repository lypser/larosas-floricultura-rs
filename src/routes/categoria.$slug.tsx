import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { fetchCategories, fetchProducts, fetchSiteSettings, type Category, type Product } from "@/lib/catalog";
import { ProductCard } from "@/components/site/product-card";
import { categoryImages } from "@/lib/images";

export const Route = createFileRoute("/categoria/$slug")({
  loader: async ({ params }) => {
    const [p, c, s] = await Promise.all([fetchProducts(), fetchCategories(), fetchSiteSettings()]);
    const category = c.find(cat => cat.slug === params.slug);
    if (!category) throw notFound();
    const filteredProducts = p.filter(prod => prod.category === category.slug);
    return { category, products: filteredProducts, categories: c, settings: s };
  },
  head: ({ loaderData }) => {
    const c = loaderData?.category;
    return {
      meta: [
        { title: `${c?.name ?? "Categoria"} — La Rosa's Floricultura` },
        { name: "description", content: c?.description ?? "" },
        { property: "og:title", content: `${c?.name} — La Rosa's` },
        { property: "og:description", content: c?.description ?? "" },
        { property: "og:url", content: `/categoria/${c?.slug ?? ""}` },
      ],
      links: [{ rel: "canonical", href: `/categoria/${c?.slug ?? ""}` }],
    };
  },
  notFoundComponent: () => {
    const { categories } = Route.useLoaderData() as { categories: Category[] };
    return (
      <div className="container-x py-24 text-center">
        <h1 className="font-serif text-4xl">Categoria não encontrada</h1>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {categories?.map((c) => (
            <Link key={c.slug} to="/categoria/$slug" params={{ slug: c.slug }} className="rounded-full border border-border px-5 py-2 text-sm hover:bg-secondary">
              {c.name}
            </Link>
          ))}
        </div>
      </div>
    );
  },
  errorComponent: () => <div className="container-x py-24">Erro ao carregar a categoria.</div>,
  component: CategoriaPage,
});

function CategoriaPage() {
  const { category, products, settings } = Route.useLoaderData() as { category: Category; products: Product[]; settings: any };

  return (
    <>
      <section className="relative">
        <div className="relative h-[42vh] min-h-[300px] w-full overflow-hidden">
          <img src={category.banner_image || categoryImages[category.slug]} alt="" className="size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-foreground/20" />
        </div>
        <div className="container-x -mt-24 relative">
          <div className="max-w-2xl rounded-2xl bg-card p-8 shadow-soft md:p-10">
            <p className="text-xs uppercase tracking-[0.3em] text-accent">
              {settings?.product_info?.category_label || "Categoria"}
            </p>

            <h1 className="mt-3 font-serif text-5xl md:text-6xl">{category.name}</h1>
            <p className="mt-4 text-muted-foreground">{category.description}</p>
          </div>
        </div>
      </section>

      <section className="container-x py-16">
        {products.length === 0 ? (
          <p className="text-muted-foreground">Em breve novos produtos nesta categoria.</p>
        ) : (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((p) => <ProductCard key={p.slug} product={p} />)}
          </div>
        )}
      </section>
    </>
  );
}
