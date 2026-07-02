import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { fetchProducts, fetchCategories, type Category, type Product } from "@/lib/catalog";
import { ProductCard } from "@/components/site/product-card";

export const Route = createFileRoute("/produtos")({
  loader: async () => {
    const [p, c] = await Promise.all([fetchProducts(), fetchCategories()]);
    return { products: p, categories: c };
  },
  head: () => ({
    meta: [
      { title: "Catálogo completo — La Rosa's Floricultura" },
      { name: "description", content: "Veja todos os buquês, arranjos e cestas da La Rosa's. Entrega no mesmo dia em Canoas." },
      { property: "og:title", content: "Catálogo completo — La Rosa's" },
      { property: "og:description", content: "Buquês, arranjos e cestas artesanais." },
      { property: "og:url", content: "/produtos" },
    ],
    links: [{ rel: "canonical", href: "/produtos" }],
  }),
  component: Produtos,
});

function Produtos() {
  const { products, categories } = Route.useLoaderData() as { products: Product[], categories: Category[] };
  const [filter, setFilter] = useState<string>("todos");
  const list = filter === "todos" ? products : products.filter((p) => p.category === filter);

  return (
    <section className="container-x py-14 md:py-20">
      <p className="text-xs uppercase tracking-[0.3em] text-accent">Catálogo</p>
      <h1 className="mt-3 font-serif text-5xl md:text-6xl">Todos os produtos</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Buquês, arranjos e cestas montados à mão com flores frescas selecionadas.
      </p>

      <div className="mt-8 flex flex-wrap gap-2">
        {[{ slug: "todos" as const, name: "Todos" }, ...categories].map((c) => (
          <button
            key={c.slug}
            onClick={() => setFilter(c.slug)}
            className={`rounded-full border px-5 py-2 text-sm transition ${
              filter === c.slug
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card hover:bg-secondary"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((p) => <ProductCard key={p.slug} product={p} />)}
      </div>
    </section>
  );
}
