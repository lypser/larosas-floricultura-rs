import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Phone, MapPin, Clock } from "lucide-react";
import { DEFAULT_WHATSAPP_NUMBER } from "@/lib/catalog";
import { supabase } from "@/integrations/supabase/client";
import { useSiteSettings } from "@/hooks/use-site-settings";

type FooterCategory = { slug: string; name: string; ordem: number };

export function Footer() {
  const { data: settings } = useSiteSettings();
  const [cats, setCats] = useState<FooterCategory[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { data } = await supabase
        .from("categories")
        .select("slug, name, ordem")
        .eq("ativa", true)
        .order("ordem", { ascending: true });
      if (!cancelled && data) setCats(data as FooterCategory[]);
    };
    load();
    const channel = supabase
      .channel("footer_categories")
      .on("postgres_changes", { event: "*", schema: "public", table: "categories" }, () => load())
      .subscribe();
    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, []);

  const f = settings?.footer || {
    about: "Floricultura artesanal em Canoas. Buquês, arranjos e cestas montados à mão com flores frescas selecionadas diariamente.",
    phone: "(51) 99157-9017",
    address: "Rua Julio de Castilhs nº 777 - Niterói - Canoas",
    hours: "Seg–Sáb · 8h às 19h",
    instagram: "@larosas.floricultura"
  };
  // DEFAULT_WHATSAPP_NUMBER kept for potential future links
  void DEFAULT_WHATSAPP_NUMBER;

  return (
    <footer className="mt-24 border-t border-border bg-secondary/40">
      <div className="container-x grid gap-12 py-16 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="font-serif text-3xl text-primary">La Rosa's</p>
          <p className="mt-2 text-sm uppercase tracking-[0.25em] text-muted-foreground">A casa das flores</p>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-foreground/80">
            {f.about}
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider">Catálogo</h3>
          <ul className="mt-4 space-y-2 text-sm">
            {cats.map((c) => (
              <li key={c.slug}>
                <Link to="/categoria/$slug" params={{ slug: c.slug }} className="text-foreground/80 hover:text-primary">
                  {c.name}
                </Link>
              </li>
            ))}
            <li><Link to="/produtos" className="text-foreground/80 hover:text-primary">Todos os produtos</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider">Atendimento</h3>
          <ul className="mt-4 space-y-3 text-sm text-foreground/80">
            <li className="flex items-start gap-2"><Phone className="mt-0.5 size-4 shrink-0" /> {f.phone}</li>
            <li className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0" /> {f.address}</li>
            <li className="flex items-start gap-2"><Clock className="mt-0.5 size-4 shrink-0" /> {f.hours}</li>
            <li>
              <a href={`https://instagram.com/${f.instagram?.replace("@", "")}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-foreground/80 hover:text-primary">
                <span className="size-4" /> {f.instagram}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60">
        <div className="container-x flex flex-col items-start justify-between gap-2 py-6 text-xs text-muted-foreground md:flex-row md:items-center">
          <p>
            © {new Date().getFullYear()} La Rosa's Floricultura. Todos os direitos reservados.
            <Link 
              to="/admin" 
              className="ml-1.5 text-[12px] opacity-[0.45] hover:opacity-90 transition-opacity cursor-pointer no-underline"
              aria-label="Acesso administrativo"
            >
              @
            </Link>
          </p>
          <div className="flex items-center gap-4">
            <p>Feito com cuidado em Canoas.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
