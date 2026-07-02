import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Plus, Minus, MessageCircle, ShoppingBag } from "lucide-react";
import { fetchCategories, fetchProducts, formatBRL, DEFAULT_WHATSAPP_NUMBER, whatsappLink, getImageUrl, type Category, type Product } from "@/lib/catalog";
import { useSiteSettings } from "@/hooks/use-site-settings";
import { productImages } from "@/lib/images";
import { ProductCard } from "@/components/site/product-card";
import { useCart } from "@/lib/cart";

export const Route = createFileRoute("/produto/$slug")({
  loader: async ({ params }) => {
    const [products, categories] = await Promise.all([fetchProducts(), fetchCategories()]);
    const product = products.find(p => p.slug === params.slug);
    if (!product) throw notFound();
    const category = categories.find((c) => c.slug === product.category) ?? null;
    return { product, allProducts: products, category };
  },
  head: ({ loaderData, params }) => {
    const p = loaderData?.product;
    return {
      meta: [
        { title: `${p?.name ?? "Produto"} — La Rosa's Floricultura` },
        { name: "description", content: p?.shortDescription ?? "" },
        { property: "og:type", content: "product" },
        { property: "og:title", content: p?.name ?? "" },
        { property: "og:description", content: p?.shortDescription ?? "" },
        { property: "og:url", content: `/produto/${params.slug}` },
      ],
      links: [{ rel: "canonical", href: `/produto/${params.slug}` }],
      scripts: p
        ? [{
            type: "application/ld+json",
            children: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Product",
              name: p.name,
              description: p.longDescription,
              offers: {
                "@type": "Offer",
                price: p.price,
                priceCurrency: "BRL",
                availability: "https://schema.org/InStock",
              },
            }),
          }]
        : [],
    };
  },
  notFoundComponent: () => (
    <div className="container-x py-24 text-center">
      <h1 className="font-serif text-4xl">Produto não encontrado</h1>
      <Link to="/produtos" className="mt-6 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground">Ver catálogo</Link>
    </div>
  ),
  errorComponent: () => <div className="container-x py-24">Erro ao carregar o produto.</div>,
  component: ProdutoPage,
});

function ProdutoPage() {
  const { product, allProducts, category } = Route.useLoaderData() as { product: Product; allProducts: Product[]; category: Category | null };
  const { data: settings } = useSiteSettings();
  const whatsapp = settings?.footer?.whatsapp || DEFAULT_WHATSAPP_NUMBER;
  const phoneDisplay = settings?.footer?.phone || "(51) 99157-9017";
  const defaultMessage = settings?.whatsapp_message || "";

  const { add } = useCart();
  const [qty, setQty] = useState(1);

  const related = allProducts.filter((p) => p.category === product.category && p.slug !== product.slug).slice(0, 4);
  
  // Se houver uma mensagem padrão, podemos usá-la ou uma específica do produto
  const waMsg = defaultMessage 
    ? `${defaultMessage}\n\nProduto: ${product.name}\nValor: ${formatBRL(product.price)}`
    : `Olá! Tenho interesse no ${product.name} (${formatBRL(product.price)}). Pode me ajudar?`;


  return (
    <>
      <section className="container-x py-10 md:py-16">
        <div className="grid gap-10 md:grid-cols-2 md:gap-14">
          <div className="aspect-[4/5] overflow-hidden rounded-3xl bg-secondary">
            {product.image ? (
              <img src={getImageUrl(product.image, product.updatedAt)} alt={product.name} className="size-full object-cover" />
            ) : (
              <img src={productImages[product.slug]} alt={product.name} className="size-full object-cover" />
            )}
          </div>
          <div>
            <Link to="/categoria/$slug" params={{ slug: product.category }} className="text-xs uppercase tracking-[0.3em] text-accent hover:underline">
              {category?.name ?? product.category}
            </Link>
            <h1 className="mt-3 font-serif text-5xl leading-tight md:text-6xl">{product.name}</h1>
            <p className="mt-4 font-serif text-3xl text-primary">{formatBRL(product.price)}</p>
            <p className="mt-6 text-foreground/80">{product.longDescription}</p>

            <ul className="mt-6 space-y-2">
              {product.includes.map((i) => (
                <li key={i} className="flex items-center gap-2 text-sm text-foreground/80">
                  <Check className="size-4 text-accent" /> {i}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-border">
                <button onClick={() => setQty(Math.max(1, qty - 1))} className="p-3" aria-label="Diminuir"><Minus className="size-4" /></button>
                <span className="w-10 text-center font-medium">{qty}</span>
                <button onClick={() => setQty(qty + 1)} className="p-3" aria-label="Aumentar"><Plus className="size-4" /></button>
              </div>
              <button
                onClick={() => add(product.slug, qty)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                <ShoppingBag className="size-4" /> Adicionar ao carrinho
              </button>
            </div>
            <a
              href={whatsappLink(waMsg, whatsapp)}
              target="_blank" 
              rel="noopener noreferrer"
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border border-whatsapp/40 bg-whatsapp/10 px-7 py-3 text-sm font-medium text-whatsapp hover:bg-whatsapp/20"
            >
              <MessageCircle className="size-4" /> Comprar pelo WhatsApp · {phoneDisplay}
            </a>

            <div className="mt-8 grid gap-3 rounded-2xl border border-border bg-card p-5 text-sm text-foreground/80 sm:grid-cols-2">
              <p><strong className="text-foreground">{settings?.product_info?.delivery_label || "Entrega"}:</strong> {settings?.product_info?.delivery_text || "mesmo dia em Canoas (pedidos até 14h)."}</p>
              <p><strong className="text-foreground">{settings?.product_info?.payment_label || "Pagamento"}:</strong> {settings?.product_info?.payment_text || "a combinar via WhatsApp após o pedido."}</p>
              <p><strong className="text-foreground">{settings?.product_info?.freshness_label || "Frescor"}:</strong> {settings?.product_info?.freshness_text || "garantia de 7 dias."}</p>
              <p><strong className="text-foreground">{settings?.product_info?.card_label || "Cartão"}:</strong> {settings?.product_info?.card_text || "mensagem escrita à mão sem custo."}</p>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="bg-secondary/40 py-16">
          <div className="container-x">
            <h2 className="font-serif text-3xl md:text-4xl">Você também pode gostar</h2>
            <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p) => <ProductCard key={p.slug} product={p} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
