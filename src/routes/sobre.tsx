import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { fetchSiteSettings, getImageUrl } from "@/lib/catalog";
import aboutCraft from "@/assets/about-craft.jpg";

export const Route = createFileRoute("/sobre")({
  head: () => ({
    meta: [
      { title: "Sobre nós — La Rosa's Floricultura" },
      { name: "description", content: "Conheça a história da La Rosa's, floricultura artesanal em Canoas." },
      { property: "og:title", content: "Sobre nós — La Rosa's" },
      { property: "og:description", content: "Floricultura artesanal em Canoas desde 2018." },
      { property: "og:url", content: "/sobre" },
    ],
    links: [{ rel: "canonical", href: "/sobre" }],
  }),
  component: Sobre,
});

function Sobre() {
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    fetchSiteSettings().then(setSettings);
  }, []);

  if (!settings) return null;

  const about = settings.about || {};

  return (
    <>
      <section className="container-x grid gap-12 py-16 md:grid-cols-2 md:items-center md:py-24">
        <div className={about.image ? "order-2 md:order-1" : ""}>
          <h1 className="font-serif text-5xl leading-tight md:text-6xl">
            {about.bio_title || "Uma história construída com flores"}
          </h1>

          <div className="mt-8 space-y-4 text-foreground/80 whitespace-pre-wrap">
            {about.bio_text || (
              <>
                <p>
                  La Rosa's nasceu em Canoas da vontade de transformar gestos em presentes inesquecíveis.
                  Cada buquê é montado à mão no dia da entrega, com flores frescas selecionadas a cada manhã
                  no nosso fornecedor de confiança.
                </p>
                <p>
                  Acreditamos que uma flor bem escolhida fala por quem entrega. Por isso cuidamos de cada detalhe:
                  do corte do papel à escolha do laço, da temperatura da água à mensagem escrita à mão no cartão, feita com a atenção que seu momento merece.
                </p>
              </>
            )}
          </div>
          <Link to="/produtos" className="mt-8 inline-flex rounded-full bg-primary px-7 py-3.5 text-sm font-medium text-primary-foreground">
            Ver nosso catálogo
          </Link>
        </div>
        <div className={about.image ? "order-1 md:order-2" : ""}>
          <img 
            src={about.image ? getImageUrl(about.image, settings.about_updated_at) : aboutCraft} 
            alt={about.bio_title || "Sobre a La Rosa's"} 
            className="aspect-[4/5] w-full rounded-3xl object-cover bloom-shadow md:aspect-[4/3]" 
          />
        </div>
      </section>


    </>
  );
}
