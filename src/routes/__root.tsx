import "@fontsource/instrument-serif/400.css";
import "@fontsource/work-sans/400.css";
import "@fontsource/work-sans/500.css";
import "@fontsource/work-sans/600.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { CartDrawer } from "@/components/site/cart-drawer";
import { WhatsAppFloat } from "@/components/site/whatsapp-float";
import { CartProvider } from "@/lib/cart";
import { TrackingProvider } from "@/components/tracking/TrackingProvider";
import { supabase } from "@/integrations/supabase/client";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-24">
      <div className="max-w-md text-center">
        <p className="font-serif text-7xl text-primary">404</p>
        <h1 className="mt-4 font-serif text-3xl">Página não encontrada</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          A página que você procura não existe ou foi movida.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-24">
      <div className="max-w-md text-center">
        <h1 className="font-serif text-2xl">Algo deu errado</h1>
        <p className="mt-2 text-sm text-muted-foreground">Tente novamente em alguns instantes.</p>
        <div className="mt-6 flex justify-center gap-2">
          <button
            onClick={() => { router.invalidate(); reset(); }}
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Tentar novamente
          </button>
          <a href="/" className="rounded-full border border-border px-5 py-2.5 text-sm font-medium hover:bg-secondary">
            Início
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "La Rosa's Floricultura — Buquês e arranjos em Canoas" },
      {
        name: "description",
        content:
          "Floricultura artesanal em Canoas. Buquês, arranjos e cestas montados à mão, com entrega no mesmo dia.",
      },
      { name: "theme-color", content: "#8b2c3f" },
      { property: "og:site_name", content: "La Rosa's Floricultura" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "La Rosa's Floricultura — Buquês e arranjos em Canoas" },
      { property: "og:description", content: "Redesigns websites with comprehensive UX, UI, and SEO audits to create modern, conversion-focused experiences." },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "La Rosa's Floricultura — Buquês e arranjos em Canoas" },
      { name: "description", content: "Redesigns websites with comprehensive UX, UI, and SEO audits to create modern, conversion-focused experiences." },
      { name: "twitter:description", content: "Redesigns websites with comprehensive UX, UI, and SEO audits to create modern, conversion-focused experiences." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/791334d5-bd46-458e-a2b7-784b9474a627/id-preview-6bb0e353--ac0af393-87db-479a-980c-c2f1429cf213.lovable.app-1780455283297.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/791334d5-bd46-458e-a2b7-784b9474a627/id-preview-6bb0e353--ac0af393-87db-479a-980c-c2f1429cf213.lovable.app-1780455283297.png" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Florist",
          name: "La Rosa's Floricultura",
          description: "Floricultura artesanal em Canoas.",
          telephone: "+55 51 99157-9017",
          areaServed: "Canoas e região",
          priceRange: "$$",
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    const refreshCatalog = () => {
      router.invalidate();
      queryClient.invalidateQueries({ queryKey: ["site-settings"] });
    };

    const channel = supabase
      .channel("catalog_public_refresh")
      .on("postgres_changes", { event: "*", schema: "public", table: "categories" }, refreshCatalog)
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, refreshCatalog)
      .on("postgres_changes", { event: "*", schema: "public", table: "menu_items" }, refreshCatalog)
      .on("postgres_changes", { event: "*", schema: "public", table: "site_settings" }, refreshCatalog)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <div className="flex min-h-screen flex-col">
          <Header />
          <main className="flex-1">
            <Outlet />
          </main>
          <Footer />
        </div>
        <CartDrawer />
        <WhatsAppFloat />
        <TrackingProvider />
      </CartProvider>
    </QueryClientProvider>
  );
}
