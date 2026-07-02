import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Truck, Heart, Sparkles, Clock } from "lucide-react";
import { fetchCategories, fetchProducts, fetchSiteSettings, type Category, type Product, getImageUrl, whatsappLink } from "@/lib/catalog";
import { heroBouquet } from "@/lib/images";
import { ProductCard } from "@/components/site/product-card";
import { GoogleReviews } from "@/components/site/google-reviews";

export const Route = createFileRoute("/")({
  loader: async () => {
    const [p, c, s] = await Promise.all([fetchProducts(), fetchCategories(), fetchSiteSettings()]);
    return { products: p, categories: c, settings: s };
  },
  head: () => ({
    meta: [
      { title: "La Rosa's Floricultura — Buquês e arranjos em Canoas" },
      { name: "description", content: "Buquês de rosas, arranjos e cestas montados à mão. Entrega no mesmo dia em Canoas." },
      { property: "og:title", content: "La Rosa's Floricultura — A casa das flores" },
      { property: "og:description", content: "Buquês, arranjos e cestas artesanais com entrega no mesmo dia em Canoas." },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Home,
});

function Home() {
  const { products, categories, settings } = Route.useLoaderData() as { products: Product[], categories: Category[], settings: any };
  const featuredSlugs = settings.featured_products || [];
  const featured = featuredSlugs.length > 0 
    ? products.filter(p => featuredSlugs.includes(p.slug))
    : products.slice(0, 4);

  const defaultHero = {
    tagline: "A casa das flores · Canoas",
    title: "Flores que dizem o que palavras não conseguem.",
    description: "Buquês, arranjos e cestas montados à mão no dia da entrega, com flores frescas selecionadas a cada manhã. Entrega no mesmo dia em Canoas.",
    ctaText: "Ver catálogo",
    image: heroBouquet
  };
  const hero = { ...defaultHero, ...(settings.hero || {}) };

  console.log("[Hero Debug] Settings Hero Value:", settings.hero);
  console.log("[Hero Debug] Hero Image URL:", hero.image);

  const defaultSections = {
    categories_title: "Escolha pelo que você sente",
    categories_subtitle: "Catálogo",
    featured_title: "Os mais pedidos",
    featured_subtitle: "Destaques",
    how_it_works_title: "Do nosso atelier até a porta de quem você ama.",
    how_it_works_subtitle: "Como funciona"
  };
  const sections = { ...defaultSections, ...(settings.home_sections || {}) };
  
  const benefits = { 
    benefit1: settings.benefits?.benefit1 ?? "",
    benefit2: settings.benefits?.benefit2 ?? "",
    benefit3: settings.benefits?.benefit3 ?? "",
    benefit4: settings.benefits?.benefit4 ?? ""
  };

  return (
    <>
      {/* HERO */}
      <section className="relative min-h-[85vh] overflow-hidden bg-[#FCFBFA] flex items-center">
        {/* Soft atmospheric gradients */}
        <div className="absolute -left-24 -top-24 size-[500px] rounded-full bg-primary/5 blur-[120px]" />
        <div className="absolute right-0 top-0 size-[600px] rounded-full bg-accent/[0.03] blur-[140px]" />
        
        <div className="container-x relative z-10 w-full max-w-[1440px] pt-8 pb-12 lg:pt-12 lg:pb-24">
          <div className="grid items-center gap-16 lg:grid-cols-12 lg:gap-24">
            
            {/* TEXT COLUMN - 40% */}
            <div className="lg:col-span-5 xl:col-span-5">
              <div className="flex flex-col items-start">
                <h1 className="font-serif text-[1.5rem] leading-[1.3] tracking-tight text-foreground md:text-[1.75rem] lg:text-[2rem] xl:text-[2.25rem]">
                  {hero.title.split(' ').map((word: string, i: number) => (
                    <span key={i} className="inline-block mr-[0.2em] last:mr-0">
                      {word}
                    </span>
                  ))}
                </h1>
                
                <p className="mt-10 max-w-[440px] text-lg leading-relaxed text-muted-foreground/80 font-light lg:text-xl">
                  {hero.description}
                </p>
                
                <div className="mt-12 flex flex-col gap-5 w-full sm:flex-row sm:w-auto">
                  <Link to="/produtos" className="group relative overflow-hidden inline-flex items-center justify-center gap-3 rounded-full bg-primary px-10 py-5 text-sm font-bold text-primary-foreground shadow-2xl shadow-primary/20 transition-all duration-500 hover:scale-[1.02] active:scale-95">
                    <span className="relative z-10">{hero.ctaText}</span>
                    <ArrowRight className="size-4 relative z-10 transition-transform duration-500 group-hover:translate-x-1.5" />
                    <div className="absolute inset-0 bg-white/10 translate-y-full transition-transform duration-500 group-hover:translate-y-0" />
                  </Link>

                  {categories[0] && (
                    <Link to="/categoria/$slug" params={{ slug: categories[0].slug }} className="inline-flex items-center justify-center gap-3 rounded-full border border-primary/10 bg-white/40 px-10 py-5 text-sm font-bold backdrop-blur-md transition-all duration-500 hover:bg-white hover:border-primary/20 hover:shadow-xl hover:shadow-black/5 active:scale-95">
                      {categories[0].name}
                    </Link>
                  )}
                </div>


              </div>
            </div>

            {/* IMAGE COLUMN - 60% */}
            <div className="lg:col-span-7 xl:col-span-7">
              <div className="relative group">
                {/* Master frame with float effect */}
                <div className="relative aspect-[1.2/1] w-full overflow-hidden rounded-[3rem] bg-[#F3F0EC] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.15)] ring-1 ring-white/20">
                  <img
                    src={getImageUrl(hero.image, settings.hero_updated_at)}
                    alt={hero.title}
                    width={2000}
                    height={1600}
                    className="size-full object-cover object-center transition-all duration-[2000ms] ease-out group-hover:scale-110"
                    onLoad={(e) => {
                      e.currentTarget.style.opacity = '1';
                    }}
                    onError={(e) => {
                      e.currentTarget.src = heroBouquet;
                    }}
                  />
                  {/* Luxury vignette */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-black/20 via-transparent to-white/10 opacity-60 pointer-events-none" />
                </div>
                
                {/* Floating detail badge - adds to premium feel */}
                <div className="absolute -bottom-8 -left-8 hidden xl:flex flex-col items-center justify-center size-32 rounded-full bg-white shadow-2xl ring-1 ring-black/[0.03] animate-float">
                   <Heart className="size-6 text-primary mb-1" />
                   <span className="text-[9px] font-bold uppercase tracking-tighter text-center leading-none">Feito com<br/>Amor</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIAS */}
      <section className="container-x py-16 md:py-24">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-accent">{sections.categories_subtitle}</p>
            <h2 className="mt-3 font-serif text-4xl md:text-5xl">{sections.categories_title}</h2>
          </div>
          <Link to="/produtos" className="hidden text-sm text-foreground/70 underline-offset-4 hover:text-primary hover:underline md:inline">
            Ver todos os produtos
          </Link>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {categories.filter(c => (c as any).show_in_home).sort((a,b) => (a.ordem ?? 0) - (b.ordem ?? 0)).map((c) => (
            <Link
              key={c.slug}
              to="/categoria/$slug"
              params={{ slug: c.slug }}
              className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-secondary"
            >
              <img 
                src={getImageUrl(c.image || "")} 
                alt={c.name}
                loading="lazy"
                className="size-full object-cover transition-transform duration-700 group-hover:scale-105" 
                onError={(e) => {
                  console.error(`[Home Debug] Image failed for category ${c.slug}:`, e.currentTarget.src);
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-foreground/15 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-background">
                <h3 className="font-serif text-3xl">{c.name}</h3>
                <p className="mt-1 max-w-xs text-sm opacity-90">
                  {c.description}
                </p>

                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium underline-offset-4 group-hover:underline">
                  Explorar <ArrowRight className="size-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* PRODUTOS EM DESTAQUE */}
      <section className="bg-secondary/40 py-16 md:py-24">
        <div className="container-x">
          <div className="flex items-end justify-between gap-6">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-accent">{sections.featured_subtitle}</p>
              <h2 className="mt-3 font-serif text-4xl md:text-5xl">{sections.featured_title}</h2>
            </div>
          </div>
          <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((p, i) => <ProductCard key={p.slug} product={p} eager={i < 2} />)}
          </div>
        </div>
      </section>

      {/* AVALIAÇÕES */}
      <GoogleReviews />

      {/* COMO FUNCIONA */}
      <section className="container-x py-16 md:py-24">
        <div className="grid gap-12 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-accent">{sections.how_it_works_subtitle}</p>
            <h2 className="mt-3 font-serif text-4xl md:text-5xl">{sections.how_it_works_title}</h2>
            <ol className="mt-8 space-y-6">
              {[
                { n: "01", t: sections.step1?.t || "Escolha o presente", d: sections.step1?.d || "Buquês, arranjos ou cestas — você seleciona o tamanho e a ocasião." },
                { n: "02", t: sections.step2?.t || "Personalize a mensagem", d: sections.step2?.d || "Inclua um cartão escrito à mão sem custo adicional." },
                { n: "03", t: sections.step3?.t || "Entrega no mesmo dia", d: sections.step3?.d || "Pedidos até 14h chegam no mesmo dia em Canoas." },
              ].map((s) => (
                <li key={s.n} className="flex gap-5">
                  <span className="font-serif text-3xl text-primary">{s.n}</span>
                  <div>
                    <p className="font-serif text-xl">{s.t}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-3xl bg-blush/60 p-10 md:p-14">
            <p className="font-serif text-3xl text-primary">Quer ajuda para escolher?</p>
            <p className="mt-3 text-foreground/80">
              Nossa equipe ajuda você a montar o presente perfeito por WhatsApp, em minutos.
            </p>
            <a
              href={whatsappLink(settings.whatsapp_message || "", settings.orders?.whatsapp || settings.footer?.whatsapp || "5551991579017")}

              target="_blank" 
              rel="noopener noreferrer"
              className="mt-6 inline-flex rounded-full bg-foreground px-7 py-3.5 text-sm font-medium text-background hover:opacity-90"
            >
              Falar com uma florista
            </a>
          </div>
        </div>
      </section>

    </>
  );
}
