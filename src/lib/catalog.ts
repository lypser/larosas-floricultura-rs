import { supabase } from "@/integrations/supabase/client";

const BUCKET = "product-images";
const SIGNED_URL_TTL = 60 * 60 * 24 * 365; // 1 ano

/**
 * Reconstrói a URL de exibição a partir do storage_path salvo no banco.
 * Padronização:
 *  - DB armazena APENAS o storage_path (ex: "abc123.jpeg")
 *  - URLs http(s)/blob/data e caminhos absolutos são passados direto (legado/local)
 *  - Para gerar URL assinada de um path, use `resolveImageUrls` (assíncrono, em lote)
 */
export function getImageUrl(path: string, updatedAt?: string) {
  if (!path) return "";
  if (path.startsWith("blob:") || path.startsWith("data:")) return path;
  if (path.startsWith("/")) return path;
  if (path.startsWith("http")) {
    // Legado: signed URL antiga já completa
    return path;
  }
  // storage_path puro — sem URL pública pois bucket é privado.
  // Retorna vazio para evitar 404; o caller deve usar resolveImageUrls.
  void updatedAt;
  return "";
}

/** Gera signed URLs em lote para uma lista de storage_paths. */
export async function resolveImageUrls(paths: string[]): Promise<Record<string, string>> {
  const clean = Array.from(new Set(paths.filter((p) => p && !p.startsWith("http") && !p.startsWith("/") && !p.startsWith("blob:") && !p.startsWith("data:"))));
  if (clean.length === 0) return {};
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(clean, SIGNED_URL_TTL);
  if (error || !data) return {};
  const out: Record<string, string> = {};
  for (const d of data) {
    if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  }
  return out;
}

export type Category = {
  slug: string;
  name: string;
  description: string;
  image?: string;
  banner_image?: string | null;
  ordem?: number;
  ativa?: boolean;
  show_in_menu?: boolean;
  show_in_home?: boolean;
  seo_title?: string | null;
  seo_description?: string | null;
};

export type Product = {
  slug: string;
  name: string;
  price: number;
  category: string;
  occasions: string[];
  image: string;       // URL pronta para <img src> (signed URL ou caminho local)
  imagePath?: string;  // storage_path bruto (filename no bucket), fonte da verdade
  shortDescription: string;
  longDescription: string;
  includes: string[];
  size: "P" | "M" | "G";
  updatedAt?: string;
};

// Fonte única de verdade: tabela `categories`. Fallback vazio apenas para tipos.
export const categories: Category[] = [];

export const products: Product[] = [];


export const occasions = [
  { slug: "namoro", name: "Namoro" },
  { slug: "aniversario", name: "Aniversário" },
  { slug: "pedido", name: "Pedido" },
  { slug: "casamento", name: "Casamento" },
  { slug: "carinho", name: "Carinho" },
  { slug: "boas-vindas", name: "Boas-vindas" },
  { slug: "agradecimento", name: "Agradecimento" },
  { slug: "amizade", name: "Amizade" },
];

export const DEFAULT_WHATSAPP_NUMBER = "5551991579017";
export const DEFAULT_WHATSAPP_MESSAGE = "Olá Elisângela! Estou no site da La Rosa's e preciso de mais informações.";


export async function fetchProducts() {
  const { data, error } = await supabase.from("products").select("*");
  if (error) throw error;

  // Resolve storage_paths em lote para signed URLs.
  const paths = data.map((p) => p.image).filter((s): s is string => !!s && !s.startsWith("http") && !s.startsWith("/"));
  const urlMap = await resolveImageUrls(paths);

  return data.map((p) => {
    const raw = p.image || "";
    const resolved = urlMap[raw] ?? getImageUrl(raw);
    return {
      ...p,
      category: p.category_slug,
      shortDescription: p.short_description || "",
      longDescription: p.long_description || "",
      image: resolved,
      imagePath: raw, // storage_path original (para edição/galeria)
      size: p.size as "P" | "M" | "G",
      updatedAt: p.updated_at,
    };
  }) as Product[];
}

export async function fetchCategories() {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("ativa", true)
    .order("ordem", { ascending: true });

  if (error) throw error;
  return data as Category[];
}

export async function fetchAllCategories() {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("ordem", { ascending: true });

  if (error) throw error;
  return data as Category[];
}

export function getProduct(slug: string, productsList: Product[] = products) {
  return productsList.find((p) => p.slug === slug);
}

export function getCategory(slug: string, categoriesList: Category[] = categories) {
  return categoriesList.find((c) => c.slug === slug);
}

export function productsByCategory(slug: string, productsList: Product[] = products) {
  return productsList.filter((p) => p.category === slug);
}

export function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function whatsappLink(message: string, number: string = DEFAULT_WHATSAPP_NUMBER) {
  let cleanNumber = number.replace(/\D/g, "");
  
  if (cleanNumber.length === 10 || cleanNumber.length === 11) {
    cleanNumber = "55" + cleanNumber;
  }
  
  const encodedText = message ? encodeURIComponent(message) : "";
  
  // Detecção de mobile robusta
  const isMobile = typeof window !== 'undefined' && (
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 0 && /Macintosh/i.test(navigator.userAgent))
  );

  if (isMobile) {
    return `https://wa.me/${cleanNumber}${encodedText ? `?text=${encodedText}` : ""}`;
  }
  
  return `https://web.whatsapp.com/send?phone=${cleanNumber}${encodedText ? `&text=${encodedText}` : ""}`;
}




export async function fetchSiteSettings() {
  const { data, error } = await supabase
    .from("site_settings")
    .select("key, value, updated_at");
  
  if (error) {
    console.error("Error fetching site settings:", error);
    return {};
  }
  
  return data.reduce((acc, curr) => ({
    ...acc,
    [curr.key]: curr.value,
    [`${curr.key}_updated_at`]: curr.updated_at
  }), {} as Record<string, any>);
}

export async function updateSiteSetting(key: string, value: any) {
  const { error } = await supabase
    .from("site_settings")
    .upsert({ key, value }, { onConflict: "key" });
  
  if (error) throw error;
}
