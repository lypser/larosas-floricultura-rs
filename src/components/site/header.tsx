import { Link, useRouterState } from "@tanstack/react-router";
import { ShoppingBag, Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

type MenuEntry = {
  id: string;
  nome: string;
  url: string;
  ordem: number;
  nova_aba: boolean;
};

function isExternal(url: string) {
  return /^(https?:|mailto:|tel:|whatsapp:)/i.test(url);
}

export function Header() {
  const { itemCount, setOpen } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [items, setItems] = useState<MenuEntry[]>([]);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const [menuRes, catRes] = await Promise.all([
        supabase
          .from("menu_items")
          .select("id, nome, url, ordem, ativo, nova_aba")
          .eq("ativo", true)
          .order("ordem", { ascending: true }),
        supabase
          .from("categories")
          .select("id, name, slug, ordem, ativa, show_in_menu")
          .eq("ativa", true)
          .eq("show_in_menu" as any, true)
          .order("ordem", { ascending: true }),
      ]);
      if (cancelled) return;
      const menu: MenuEntry[] = (menuRes.data ?? []).map((m: any) => ({
        id: `m-${m.id}`,
        nome: m.nome,
        url: m.url,
        ordem: m.ordem ?? 0,
        nova_aba: !!m.nova_aba,
      }));
      const cats: MenuEntry[] = (catRes.data ?? []).map((c: any) => ({
        id: `c-${c.id}`,
        nome: c.name,
        url: `/categoria/${c.slug}`,
        ordem: c.ordem ?? 0,
        nova_aba: false,
      }));
      const merged = [...cats, ...menu].sort((a, b) => a.ordem - b.ordem);
      setItems(merged);
    };
    load();
    const channel = supabase
      .channel("menu_and_categories_public")
      .on("postgres_changes", { event: "*", schema: "public", table: "menu_items" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "categories" }, () => load())
      .subscribe();
    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, []);

  const renderLink = (item: MenuEntry, extraClass: string, onClick?: () => void) => {
    const active = pathname === item.url;
    const className = cn(extraClass, active && "text-primary");
    const external = isExternal(item.url);
    const openNewTab = item.nova_aba || external;
    return (
      <a
        key={item.id}
        href={item.url}
        target={openNewTab ? "_blank" : undefined}
        rel={openNewTab ? "noopener noreferrer" : undefined}
        className={className}
        onClick={onClick}
      >
        {item.nome}
      </a>
    );
  };

  return (
    <header className={cn(
      "sticky top-0 z-40 transition-colors duration-300",
      isScrolled
        ? "bg-white/90 backdrop-blur-md shadow-[0_1px_2px_rgba(0,0,0,0.03)] border-b border-black/[0.02]"
        : "bg-white/0 border-b border-transparent"
    )}>
      <div className={cn(
        "container-x flex items-center justify-between gap-6 transition-[height] duration-300 ease-in-out will-change-[height]",
        isScrolled ? "h-20 lg:h-24" : "h-28 lg:h-32"
      )}>

        <Link to="/" className="header-logo" aria-label="La Rosa's — Início">
          <img
            src="/uploads/colado-1780717065626.png"
            alt="La Rosa's Floricultura"
          />
          <span>A casa das flores</span>
        </Link>

        <nav className="hidden items-center gap-8 text-sm md:flex">
          {items.map((item) =>
            renderLink(item, "text-foreground/80 transition-colors hover:text-primary"),
          )}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setOpen(true)}
            className="relative inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium transition-colors hover:bg-secondary"
            aria-label={`Abrir carrinho com ${itemCount} itens`}
          >
            <ShoppingBag className="size-4" />
            <span className="hidden sm:inline">Carrinho</span>
            {itemCount > 0 && (
              <span className="ml-1 inline-flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                {itemCount}
              </span>
            )}
          </button>
          <button
            className="inline-flex size-10 items-center justify-center rounded-full border border-border md:hidden"
            onClick={() => setMenuOpen((s) => !s)}
            aria-label="Abrir menu"
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-border bg-background md:hidden">
          <nav className="container-x flex flex-col py-4 text-base">
            {items.map((item) =>
              renderLink(item, "py-3 text-foreground/90", () => setMenuOpen(false)),
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
