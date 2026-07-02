import { createServerFn } from "@tanstack/react-start";

export type CatalogAnalysisReport = {
  ok: boolean;
  url: string;
  finalUrl?: string;
  httpStatus?: number;
  reachable: boolean;
  isErrorPage: boolean;
  productsFound: number;
  fields: {
    name: boolean;
    price: boolean;
    description: boolean;
    image: boolean;
    link: boolean;
  };
  limitations: string[];
  alternatives: string[];
  rawSnippet?: string;
  durationMs: number;
};

function validateInput(input: unknown): { url: string } {
  const data = (input ?? {}) as { url?: unknown };
  if (typeof data.url !== "string" || !data.url.trim()) {
    throw new Error("URL é obrigatória");
  }
  const url = data.url.trim();
  try {
    new URL(url);
  } catch {
    throw new Error("URL inválida");
  }
  return { url };
}

export const analyzeWhatsappCatalog = createServerFn({ method: "POST" })
  .inputValidator(validateInput)
  .handler(async ({ data }): Promise<CatalogAnalysisReport> => {
    const started = Date.now();
    const { url } = data;

    const report: CatalogAnalysisReport = {
      ok: false,
      url,
      reachable: false,
      isErrorPage: false,
      productsFound: 0,
      fields: { name: false, price: false, description: false, image: false, link: false },
      limitations: [],
      alternatives: [],
      durationMs: 0,
    };

    try {
      const res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
        },
      });

      report.httpStatus = res.status;
      report.finalUrl = res.url;
      report.reachable = true;

      const html = await res.text();
      report.rawSnippet = html.slice(0, 500);

      const lowered = html.toLowerCase();
      const isFbError =
        lowered.includes("sorry, something went wrong") ||
        (lowered.includes("<title>error</title>") && lowered.includes("facebook"));

      report.isErrorPage = isFbError || res.status >= 400;

      // Heurísticas — tentar identificar marcadores de produto
      const ogTitle = /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i.exec(html)?.[1];
      const ogDescription = /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i.exec(html)?.[1];
      const ogImage = /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html)?.[1];

      if (!report.isErrorPage) {
        report.fields.name = !!ogTitle;
        report.fields.description = !!ogDescription;
        report.fields.image = !!ogImage;
        // Preços e link de produto não são expostos no link público
      }

      // Diagnóstico
      if (report.isErrorPage) {
        report.limitations.push(
          "O endpoint público wa.me/c/<numero> respondeu com uma página de erro da Meta quando acessado por um servidor (sem o app WhatsApp instalado).",
          "Esse link é um deep link: foi projetado para abrir o catálogo dentro do aplicativo WhatsApp do usuário, não para retornar dados estruturados via HTTP.",
          "Não há JSON, HTML estruturado, feed nem endpoint público de listagem associado a esse link.",
          "Qualquer tentativa de extrair produtos a partir dele seria scraping de uma página que sequer é renderizada fora do app — frágil, instável e contra os Termos da Meta.",
        );
        report.alternatives.push(
          "Graph API da Meta (Commerce Catalog): GET /{catalog-id}/products — requer Catalog ID + Access Token com a permissão catalog_management. Retorna nome, descrição, preço, imagens, categorias e disponibilidade de forma oficial e estável.",
          "Feed de catálogo (CSV/XML) gerado no Commerce Manager: URL pública/privada que pode ser baixada e parseada periodicamente. Mais simples, sem token, ideal para sincronização agendada.",
          "Webhooks de catálogo da Meta para receber atualizações em tempo real (requer Graph API).",
        );
      } else if (ogTitle || ogDescription) {
        report.limitations.push(
          "A página respondeu, mas só foram encontrados metadados Open Graph genéricos do catálogo (título/descrição/imagem de capa) — não a lista de produtos.",
          "O catálogo público do WhatsApp não expõe a listagem de produtos via HTTP; ela é carregada dentro do app a partir das APIs internas da Meta, que não são públicas.",
        );
        report.alternatives.push(
          "Graph API (Commerce Catalog) com Catalog ID + Access Token.",
          "Feed CSV/XML do Commerce Manager.",
        );
      } else {
        report.limitations.push("Resposta sem marcadores reconhecíveis de catálogo.");
      }

      report.ok = !report.isErrorPage && (report.fields.name || report.fields.description || report.fields.image);
    } catch (err) {
      report.reachable = false;
      report.limitations.push(`Falha ao acessar a URL: ${err instanceof Error ? err.message : String(err)}`);
      report.alternatives.push(
        "Graph API da Meta (Commerce Catalog) — caminho oficial.",
        "Feed CSV/XML do Commerce Manager.",
      );
    }

    report.durationMs = Date.now() - started;
    return report;
  });
