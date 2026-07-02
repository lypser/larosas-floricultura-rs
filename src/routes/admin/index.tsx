import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { LayoutDashboard, Package, Tag, LogOut, Plus, Pencil, Trash2, Save, X, Image as ImageIcon, Loader2, Settings, Truck, Heart, Sparkles, Clock, Download, Images, Menu as MenuIcon, Search } from "lucide-react";
import { ProductImporter } from "@/components/admin/ProductImporter";
import { QuickImageLinker } from "@/components/admin/QuickImageLinker";
import { MenuManager } from "@/components/admin/MenuManager";
import { fetchProducts, fetchCategories, fetchAllCategories, getImageUrl, fetchSiteSettings, updateSiteSetting, type Product, type Category } from "@/lib/catalog";
import { supabase } from "@/integrations/supabase/client";
import { analyzeWhatsappCatalog, type CatalogAnalysisReport } from "@/lib/api/whatsappCatalog.functions";
import { useServerFn } from "@tanstack/react-start";

export const Route = createFileRoute("/admin/")({
  component: AdminLayout,
});

function AdminLayout() {
  const [activeTab, setActiveTab] = useState<"products" | "categories" | "site" | "import" | "quickImages" | "menu">("products");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  // Simple auth for demo purposes
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === "admin123") {
      setIsLoggedIn(true);
    } else {
      alert("Senha incorreta");
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center px-4">
        <form onSubmit={handleLogin} className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-card p-8 shadow-soft">
          <div className="text-center">
            <h1 className="font-serif text-3xl">Painel Admin</h1>
            <p className="mt-2 text-sm text-muted-foreground">Acesse para gerenciar sua loja</p>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Senha de acesso</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Digite a senha..."
              autoFocus
            />
          </div>
          <button type="submit" className="w-full rounded-full bg-primary py-3 text-sm font-semibold text-primary-foreground hover:opacity-90">
            Entrar no painel
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="container-x min-h-[80vh] py-10">
      <div className="flex flex-col gap-8 md:flex-row">
        <aside className="w-full space-y-2 md:w-64">
          <button
            onClick={() => setActiveTab("products")}
            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${activeTab === "products" ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}
          >
            <Package className="size-4" /> Produtos
          </button>
          <button
            onClick={() => setActiveTab("quickImages")}
            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${activeTab === "quickImages" ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}
          >
            <Images className="size-4" /> Vinculação Rápida
          </button>

          <button
            onClick={() => setActiveTab("categories")}
            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${activeTab === "categories" ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}
          >
            <Tag className="size-4" /> Categorias
          </button>
          <button
            onClick={() => setActiveTab("menu")}
            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${activeTab === "menu" ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}
          >
            <MenuIcon className="size-4" /> Menu do Site
          </button>
          <button
            onClick={() => setActiveTab("site")}
            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${activeTab === "site" ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}
          >
            <Settings className="size-4" /> Configurações Site
          </button>
          <button
            onClick={() => setActiveTab("import")}
            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${activeTab === "import" ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}
          >
            <Download className="size-4" /> Importar WhatsApp
          </button>
          <div className="pt-4 mt-4 border-t border-border">
            <button
              onClick={() => setIsLoggedIn(false)}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOut className="size-4" /> Sair
            </button>
          </div>
        </aside>

        <main className="flex-1 space-y-6">
          {activeTab === "products" ? <ProductManager /> : activeTab === "categories" ? <CategoryManager /> : activeTab === "site" ? <SiteManager /> : activeTab === "quickImages" ? <QuickImageLinker /> : activeTab === "menu" ? <MenuManager /> : <ImportManager />}
        </main>
      </div>
    </div>
  );
}

type BulkOp = "increase_pct" | "decrease_pct" | "increase_fixed" | "decrease_fixed" | "set_value";
type SortKey = "name" | "price_asc" | "price_desc" | "category" | "recent" | "oldest";

function formatBRL(n: number) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

async function logPriceChanges(rows: Array<{ slug: string; name: string; oldPrice: number; newPrice: number; type: string }>) {
  if (rows.length === 0) return;
  const payload = rows
    .filter(r => Number(r.oldPrice) !== Number(r.newPrice))
    .map(r => ({
      product_slug: r.slug,
      product_name: r.name,
      old_price: r.oldPrice,
      new_price: r.newPrice,
      change_type: r.type,
      changed_by: "admin",
    }));
  if (payload.length === 0) return;
  await supabase.from("product_price_history" as any).insert(payload);
}

function ProductManager() {
  const [localProducts, setLocalProducts] = useState<Product[]>([]);
  const [localCategories, setLocalCategories] = useState<Category[]>([]);
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Quick-edit + filters + bulk
  const [quickEditSlug, setQuickEditSlug] = useState<string | null>(null);
  const [quickEditValue, setQuickEditValue] = useState<string>("");
  const [view, setView] = useState<"cards" | "table">("cards");
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [priceMin, setPriceMin] = useState<string>("");
  const [priceMax, setPriceMax] = useState<string>("");
  const [sortKey, setSortKey] = useState<SortKey>("recent");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkOp, setBulkOp] = useState<BulkOp>("increase_pct");
  const [bulkValue, setBulkValue] = useState<string>("10");
  const [bulkScope, setBulkScope] = useState<"selected" | "filtered" | "all" | "category">("filtered");
  const [bulkCategory, setBulkCategory] = useState<string>("all");
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const [bulkPreview, setBulkPreview] = useState<Array<{ slug: string; name: string; oldPrice: number; newPrice: number }>>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  const [form, setForm] = useState<Partial<Product>>({
    name: "", price: 0, category: localCategories[0]?.slug || "", shortDescription: "", longDescription: "", image: "", slug: "", size: "M", includes: [], occasions: []
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [p, c] = await Promise.all([fetchProducts(), fetchCategories()]);
        setLocalProducts(p);
        setLocalCategories(c);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
    const channel = supabase
      .channel("admin_products_catalog_refresh")
      .on("postgres_changes", { event: "*", schema: "public", table: "categories" }, () => loadData())
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => loadData())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleDelete = async (slug: string) => {
    if (confirm("Deseja realmente excluir este produto?")) {
      const { error } = await supabase.from("products").delete().eq("slug", slug);
      if (error) {
        alert("Erro ao excluir: " + error.message);
        return;
      }
      setLocalProducts(localProducts.filter(p => p.slug !== slug));
      setSelected(prev => { const n = new Set(prev); n.delete(slug); return n; });
    }
  };

  const handleEdit = (product: Product) => {
    setForm(product);
    setEditingId(product.slug);
    setIsAdding(false);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const localUrl = URL.createObjectURL(file);
    setForm(prev => ({ ...prev, image: localUrl }));
    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `${fileName}`;
      const { error: uploadError } = await supabase.storage.from("product-images").upload(filePath, file);
      if (uploadError) throw uploadError;
      const { data: signedData, error: signedError } = await supabase.storage
        .from("product-images")
        .createSignedUrl(filePath, 315360000);
      if (signedError) throw signedError;
      setForm(prev => ({ ...prev, image: signedData.signedUrl }));
    } catch (err: any) {
      alert("Erro no upload: " + err.message);
      setForm(prev => ({ ...prev, image: "" }));
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const slug = form.slug || form.name?.toLowerCase().replace(/ /g, "-").normalize("NFD").replace(/[\u0300-\u036f]/g, "") || "new-product";
      const now = new Date().toISOString();
      const newPrice = Number(form.price);
      const productData = {
        name: form.name || "Sem nome",
        price: newPrice,
        category_slug: form.category || localCategories[0]?.slug || "",
        short_description: form.shortDescription || "",
        long_description: form.longDescription || "",
        image: form.image || "",
        occasions: form.occasions || [],
        includes: form.includes || [],
        size: (form.size as any) || "M",
        slug: slug,
        updated_at: now
      };

      if (isAdding) {
        const { error } = await supabase.from("products").insert([productData]);
        if (error) throw error;
        setLocalProducts([...localProducts, { ...form, slug, category: productData.category_slug, updatedAt: now } as Product]);
      } else {
        if (!editingId) return;
        const prev = localProducts.find(p => p.slug === editingId);
        const { error } = await supabase.from("products").update(productData).eq("slug", editingId);
        if (error) throw error;
        if (prev && prev.price !== newPrice) {
          await logPriceChanges([{ slug: editingId, name: productData.name, oldPrice: prev.price, newPrice, type: "manual" }]);
        }
        setLocalProducts(localProducts.map(p => p.slug === editingId ? { ...p, ...form, category: productData.category_slug, updatedAt: now } as Product : p));
      }

      await router.invalidate();
      setEditingId(null);
      setIsAdding(false);
      setForm({ name: "", price: 0, category: localCategories[0]?.slug || "", shortDescription: "", longDescription: "", image: "", slug: "", size: "M", includes: [], occasions: [] });
    } catch (err: any) {
      alert("Erro ao salvar: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // ---- Quick edit ----
  const startQuickEdit = (p: Product) => {
    setQuickEditSlug(p.slug);
    setQuickEditValue(String(p.price));
  };

  const commitQuickEdit = async (slug: string) => {
    const product = localProducts.find(p => p.slug === slug);
    if (!product) { setQuickEditSlug(null); return; }
    const raw = quickEditValue.replace(",", ".").trim();
    const newPrice = Number(raw);
    setQuickEditSlug(null);
    if (!isFinite(newPrice) || newPrice < 0 || newPrice === product.price) return;
    const now = new Date().toISOString();
    const { error } = await supabase.from("products").update({ price: newPrice, updated_at: now }).eq("slug", slug);
    if (error) { alert("Erro ao salvar preço: " + error.message); return; }
    await logPriceChanges([{ slug, name: product.name, oldPrice: product.price, newPrice, type: "quick" }]);
    setLocalProducts(prev => prev.map(p => p.slug === slug ? { ...p, price: newPrice, updatedAt: now } : p));
  };

  // ---- Filter & sort ----
  const filtered = localProducts.filter(p => {
    if (filterCategory !== "all" && p.category !== filterCategory) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!p.name.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) return false;
    }
    const min = priceMin ? Number(priceMin) : -Infinity;
    const max = priceMax ? Number(priceMax) : Infinity;
    if (p.price < min || p.price > max) return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (sortKey) {
      case "name": return a.name.localeCompare(b.name);
      case "price_asc": return a.price - b.price;
      case "price_desc": return b.price - a.price;
      case "category": return a.category.localeCompare(b.category);
      case "oldest": return new Date(a.updatedAt || 0).getTime() - new Date(b.updatedAt || 0).getTime();
      case "recent":
      default: return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
    }
  });

  const allFilteredSelected = sorted.length > 0 && sorted.every(p => selected.has(p.slug));
  const categoryNameBySlug = new Map(localCategories.map((c) => [c.slug, c.name]));
  const categoryLabel = (slug: string) => categoryNameBySlug.get(slug) ?? slug;
  const toggleAllFiltered = () => {
    setSelected(prev => {
      const n = new Set(prev);
      if (allFilteredSelected) sorted.forEach(p => n.delete(p.slug));
      else sorted.forEach(p => n.add(p.slug));
      return n;
    });
  };
  const toggleOne = (slug: string) => {
    setSelected(prev => { const n = new Set(prev); n.has(slug) ? n.delete(slug) : n.add(slug); return n; });
  };

  // ---- Bulk ----
  const computeNewPrice = (current: number): number => {
    const v = Number(bulkValue.replace(",", "."));
    if (!isFinite(v)) return current;
    let next = current;
    if (bulkOp === "increase_pct") next = current * (1 + v / 100);
    if (bulkOp === "decrease_pct") next = current * (1 - v / 100);
    if (bulkOp === "increase_fixed") next = current + v;
    if (bulkOp === "decrease_fixed") next = current - v;
    if (bulkOp === "set_value") next = v;
    return Math.max(0, Math.round(next * 100) / 100);
  };

  const getBulkTargets = (): Product[] => {
    if (bulkScope === "selected") return localProducts.filter(p => selected.has(p.slug));
    if (bulkScope === "all") return localProducts;
    if (bulkScope === "category") return bulkCategory === "all" ? localProducts : localProducts.filter(p => p.category === bulkCategory);
    return sorted;
  };

  const openBulkConfirm = () => {
    const targets = getBulkTargets();
    const preview = targets.map(p => ({ slug: p.slug, name: p.name, oldPrice: p.price, newPrice: computeNewPrice(p.price) }));
    setBulkPreview(preview);
    setBulkConfirm(true);
  };

  const applyBulk = async () => {
    const changes = bulkPreview.filter(c => c.oldPrice !== c.newPrice);
    if (changes.length === 0) { setBulkConfirm(false); setBulkOpen(false); return; }
    setIsSaving(true);
    try {
      const now = new Date().toISOString();
      // Group by newPrice to minimize requests
      const groups = new Map<number, string[]>();
      for (const c of changes) {
        const arr = groups.get(c.newPrice) || [];
        arr.push(c.slug);
        groups.set(c.newPrice, arr);
      }
      for (const [price, slugs] of groups) {
        const { error } = await supabase.from("products").update({ price, updated_at: now }).in("slug", slugs);
        if (error) throw error;
      }
      await logPriceChanges(changes.map(c => ({ ...c, type: "bulk" })));
      setLocalProducts(prev => prev.map(p => {
        const c = changes.find(x => x.slug === p.slug);
        return c ? { ...p, price: c.newPrice, updatedAt: now } : p;
      }));
      setBulkConfirm(false);
      setBulkOpen(false);
      setSelected(new Set());
    } catch (err: any) {
      alert("Erro na atualização em massa: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const openHistory = async () => {
    setHistoryOpen(true);
    const { data } = await supabase.from("product_price_history" as any).select("*").order("created_at", { ascending: false }).limit(100);
    setHistory((data as any[]) || []);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  const PriceCell = ({ p }: { p: Product }) => {
    if (quickEditSlug === p.slug) {
      return (
        <input
          autoFocus
          type="number"
          step="0.01"
          value={quickEditValue}
          onChange={(e) => setQuickEditValue(e.target.value)}
          onBlur={() => commitQuickEdit(p.slug)}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") { setQuickEditSlug(null); }
          }}
          className="w-24 rounded-md border border-primary px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        />
      );
    }
    return (
      <button
        onClick={() => startQuickEdit(p)}
        className="group inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
        title="Clique para editar preço"
      >
        {formatBRL(p.price)}
        <Pencil className="size-3 opacity-0 transition-opacity group-hover:opacity-100" />
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-3xl">Gerenciar Produtos</h2>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setBulkOpen(true)}
            className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-secondary"
          >
            <Sparkles className="size-4" /> Atualização em Massa
          </button>
          <button
            onClick={openHistory}
            className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-secondary"
          >
            <Clock className="size-4" /> Histórico
          </button>
          <button
            onClick={() => alert("Importação por planilha Excel/CSV em breve. A estrutura de histórico de preços já está pronta no banco.")}
            className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-secondary"
            title="Importar preços via planilha (em breve)"
          >
            <Download className="size-4" /> Importar Planilha
          </button>
          <button
            onClick={() => { setIsAdding(true); setEditingId(null); setForm({ name: "", price: 0, category: localCategories[0]?.slug || "", size: "M", shortDescription: "", longDescription: "", image: "", includes: [], occasions: [] }); }}
            className="flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90"
          >
            <Plus className="size-4" /> Novo Produto
          </button>
        </div>
      </div>

      {/* Toolbar: search + filters + sort + view */}
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por nome ou categoria..."
            className="md:col-span-4 rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="md:col-span-2 rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">Todas categorias</option>
            {localCategories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
          <input
            type="number"
            value={priceMin}
            onChange={(e) => setPriceMin(e.target.value)}
            placeholder="Preço min"
            className="md:col-span-1 rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <input
            type="number"
            value={priceMax}
            onChange={(e) => setPriceMax(e.target.value)}
            placeholder="Preço max"
            className="md:col-span-1 rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            className="md:col-span-2 rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="recent">Mais recente</option>
            <option value="oldest">Mais antigo</option>
            <option value="name">Nome (A-Z)</option>
            <option value="price_asc">Preço ↑</option>
            <option value="price_desc">Preço ↓</option>
            <option value="category">Categoria</option>
          </select>
          <div className="md:col-span-2 flex gap-2">
            <button
              onClick={() => setView("cards")}
              className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium ${view === "cards" ? "bg-primary text-primary-foreground" : "border border-border hover:bg-secondary"}`}
            >Cards</button>
            <button
              onClick={() => setView("table")}
              className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium ${view === "table" ? "bg-primary text-primary-foreground" : "border border-border hover:bg-secondary"}`}
            >Tabela</button>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <span>{sorted.length} produto(s) listado(s) • {selected.size} selecionado(s)</span>
          {selected.size > 0 && (
            <button onClick={() => setSelected(new Set())} className="underline hover:text-foreground">Limpar seleção</button>
          )}
        </div>
      </div>

      {(editingId || isAdding) && (
        <div className="rounded-2xl border-2 border-primary/20 bg-card p-6 shadow-sm animate-in fade-in slide-in-from-top-4">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-serif text-xl">{isAdding ? "Adicionar Novo Produto" : "Editar Produto"}</h3>
            <button onClick={() => { setEditingId(null); setIsAdding(false); }} className="text-muted-foreground hover:text-foreground">
              <X className="size-5" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Nome do Produto</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Preço (R$)</label>
              <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Categoria</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-background">
                {localCategories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Imagem do Produto</label>
              <div className="flex flex-col gap-2">
                {form.image && (
                  <div className="mb-2 size-20 overflow-hidden rounded-lg bg-secondary border border-border">
                    <img src={getImageUrl(form.image)} alt="Preview" className="size-full object-cover" />
                  </div>
                )}
                <div className="flex gap-2">
                  <input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="Nome do arquivo ou URL..." className="flex-1 rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                  <div className="relative">
                    <input type="file" accept="image/*" onChange={handleUpload} className="absolute inset-0 cursor-pointer opacity-0" disabled={isUploading} />
                    <button type="button" className="flex h-full items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm font-medium hover:bg-secondary/80 disabled:opacity-50">
                      {isUploading ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Upload
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Descrição Curta</label>
              <textarea value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} rows={2} className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Descrição Longa (Página do Produto)</label>
              <textarea value={form.longDescription} onChange={(e) => setForm({ ...form, longDescription: e.target.value })} rows={4} className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Itens Inclusos (um por linha)</label>
              <textarea value={form.includes?.join("\n")} onChange={(e) => setForm({ ...form, includes: e.target.value.split("\n").filter(i => i.trim() !== "") })} rows={3} className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button disabled={isSaving} onClick={() => { setEditingId(null); setIsAdding(false); }} className="rounded-full px-6 py-2 text-sm font-medium hover:bg-secondary disabled:opacity-50">Cancelar</button>
            <button disabled={isSaving} onClick={handleSave} className="flex items-center gap-2 rounded-full bg-primary px-8 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50">
              {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} {isAdding ? "Adicionar Produto" : "Salvar Alterações"}
            </button>
          </div>
        </div>
      )}

      {view === "cards" ? (
        <div className="grid gap-4">
          {sorted.map((p) => (
            <div key={p.slug} className={`flex items-center gap-4 rounded-2xl border bg-card p-4 transition-all hover:shadow-soft ${selected.has(p.slug) ? "border-primary" : "border-border"}`}>
              <input type="checkbox" checked={selected.has(p.slug)} onChange={() => toggleOne(p.slug)} className="size-4 accent-primary" />
              <div className="size-16 overflow-hidden rounded-xl bg-secondary">
                {p.image ? <img src={getImageUrl(p.image, p.updatedAt)} alt="" className="size-full object-cover" /> : <div className="flex size-full items-center justify-center text-muted-foreground"><ImageIcon className="size-6" /></div>}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-serif text-lg leading-none">{p.name}</h4>
                <p className="mt-1 text-sm text-muted-foreground truncate">{p.shortDescription}</p>
                <div className="mt-2 flex items-center gap-3">
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase text-secondary-foreground">{categoryLabel(p.category)}</span>
                  <PriceCell p={p} />
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => startQuickEdit(p)} className="flex h-9 items-center gap-1 rounded-full border border-border px-3 text-xs font-medium hover:bg-secondary" title="Editar preço rapidamente">
                  <Pencil className="size-3" /> Editar
                </button>
                <button onClick={() => handleEdit(p)} className="flex size-9 items-center justify-center rounded-full border border-border transition-colors hover:bg-primary hover:text-primary-foreground" title="Editar tudo">
                  <Pencil className="size-4" />
                </button>
                <button onClick={() => handleDelete(p.slug)} className="flex size-9 items-center justify-center rounded-full border border-border transition-colors hover:bg-destructive hover:text-destructive-foreground" title="Excluir">
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="p-3 text-left"><input type="checkbox" checked={allFilteredSelected} onChange={toggleAllFiltered} className="size-4 accent-primary" /></th>
                <th className="p-3 text-left">Imagem</th>
                <th className="p-3 text-left">Nome</th>
                <th className="p-3 text-left">Categoria</th>
                <th className="p-3 text-left">Preço</th>
                <th className="p-3 text-left">Status</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(p => (
                <tr key={p.slug} className={`border-t border-border ${selected.has(p.slug) ? "bg-primary/5" : ""}`}>
                  <td className="p-3"><input type="checkbox" checked={selected.has(p.slug)} onChange={() => toggleOne(p.slug)} className="size-4 accent-primary" /></td>
                  <td className="p-3">
                    <div className="size-10 overflow-hidden rounded-lg bg-secondary">
                      {p.image ? <img src={getImageUrl(p.image, p.updatedAt)} alt="" className="size-full object-cover" /> : <div className="flex size-full items-center justify-center text-muted-foreground"><ImageIcon className="size-4" /></div>}
                    </div>
                  </td>
                  <td className="p-3 font-medium">{p.name}</td>
                  <td className="p-3 text-muted-foreground">{categoryLabel(p.category)}</td>
                  <td className="p-3"><PriceCell p={p} /></td>
                  <td className="p-3"><span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold uppercase text-green-700">Ativo</span></td>
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleEdit(p)} className="flex size-8 items-center justify-center rounded-full border border-border hover:bg-primary hover:text-primary-foreground" title="Editar"><Pencil className="size-3.5" /></button>
                      <button onClick={() => handleDelete(p.slug)} className="flex size-8 items-center justify-center rounded-full border border-border hover:bg-destructive hover:text-destructive-foreground" title="Excluir"><Trash2 className="size-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {sorted.length === 0 && (
                <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">Nenhum produto encontrado.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Bulk modal */}
      {bulkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => !bulkConfirm && setBulkOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-card p-6 shadow-xl" onClick={e => e.stopPropagation()}>
            {!bulkConfirm ? (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-serif text-xl">Atualização em Massa</h3>
                  <button onClick={() => setBulkOpen(false)}><X className="size-5" /></button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Aplicar em</label>
                    <select value={bulkScope} onChange={(e) => setBulkScope(e.target.value as any)} className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
                      <option value="filtered">Produtos visíveis (filtrados)</option>
                      <option value="selected" disabled={selected.size === 0}>Apenas selecionados ({selected.size})</option>
                      <option value="all">Todos os produtos ({localProducts.length})</option>
                      <option value="category">Por categoria...</option>
                    </select>
                  </div>
                  {bulkScope === "category" && (
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Categoria</label>
                      <select value={bulkCategory} onChange={(e) => setBulkCategory(e.target.value)} className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
                        <option value="all">Todas</option>
                        {localCategories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Operação</label>
                    <select value={bulkOp} onChange={(e) => setBulkOp(e.target.value as BulkOp)} className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
                      <option value="increase_pct">Aumentar por porcentagem (%)</option>
                      <option value="decrease_pct">Diminuir por porcentagem (%)</option>
                      <option value="increase_fixed">Aumentar valor fixo (R$)</option>
                      <option value="decrease_fixed">Diminuir valor fixo (R$)</option>
                      <option value="set_value">Definir preço específico (R$)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Valor</label>
                    <input type="number" step="0.01" value={bulkValue} onChange={(e) => setBulkValue(e.target.value)} className="mt-1 w-full rounded-lg border border-input px-3 py-2 text-sm" />
                  </div>
                </div>
                <div className="mt-6 flex justify-end gap-3">
                  <button onClick={() => setBulkOpen(false)} className="rounded-full px-6 py-2 text-sm font-medium hover:bg-secondary">Cancelar</button>
                  <button onClick={openBulkConfirm} className="rounded-full bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">Pré-visualizar</button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-serif text-xl">Confirmar Alteração</h3>
                  <button onClick={() => setBulkConfirm(false)}><X className="size-5" /></button>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  <strong>{bulkPreview.filter(p => p.oldPrice !== p.newPrice).length}</strong> produto(s) serão alterados.
                </p>
                <div className="max-h-72 overflow-y-auto rounded-lg border border-border">
                  <table className="w-full text-xs">
                    <thead className="bg-secondary/50">
                      <tr><th className="p-2 text-left">Produto</th><th className="p-2 text-right">Atual</th><th className="p-2 text-right">Novo</th></tr>
                    </thead>
                    <tbody>
                      {bulkPreview.slice(0, 50).map(p => (
                        <tr key={p.slug} className="border-t border-border">
                          <td className="p-2 truncate">{p.name}</td>
                          <td className="p-2 text-right">{formatBRL(p.oldPrice)}</td>
                          <td className={`p-2 text-right font-semibold ${p.newPrice > p.oldPrice ? "text-green-600" : p.newPrice < p.oldPrice ? "text-red-600" : ""}`}>{formatBRL(p.newPrice)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {bulkPreview.length > 50 && <p className="p-2 text-center text-xs text-muted-foreground">+ {bulkPreview.length - 50} produtos</p>}
                </div>
                <div className="mt-6 flex justify-end gap-3">
                  <button disabled={isSaving} onClick={() => setBulkConfirm(false)} className="rounded-full px-6 py-2 text-sm font-medium hover:bg-secondary">Voltar</button>
                  <button disabled={isSaving} onClick={applyBulk} className="flex items-center gap-2 rounded-full bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50">
                    {isSaving && <Loader2 className="size-4 animate-spin" />} Confirmar e Aplicar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* History modal */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setHistoryOpen(false)}>
          <div className="w-full max-w-2xl rounded-2xl bg-card p-6 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-xl">Histórico de Preços</h3>
              <button onClick={() => setHistoryOpen(false)}><X className="size-5" /></button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto rounded-lg border border-border">
              <table className="w-full text-xs">
                <thead className="bg-secondary/50 sticky top-0">
                  <tr>
                    <th className="p-2 text-left">Data</th>
                    <th className="p-2 text-left">Produto</th>
                    <th className="p-2 text-right">Antigo</th>
                    <th className="p-2 text-right">Novo</th>
                    <th className="p-2 text-left">Tipo</th>
                    <th className="p-2 text-left">Usuário</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h: any) => (
                    <tr key={h.id} className="border-t border-border">
                      <td className="p-2">{new Date(h.created_at).toLocaleString("pt-BR")}</td>
                      <td className="p-2 truncate">{h.product_name || h.product_slug}</td>
                      <td className="p-2 text-right">{formatBRL(Number(h.old_price))}</td>
                      <td className={`p-2 text-right font-semibold ${Number(h.new_price) > Number(h.old_price) ? "text-green-600" : "text-red-600"}`}>{formatBRL(Number(h.new_price))}</td>
                      <td className="p-2">{h.change_type}</td>
                      <td className="p-2">{h.changed_by}</td>
                    </tr>
                  ))}
                  {history.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Nenhuma alteração registrada ainda.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type CategoryForm = {
  name: string;
  slug: string;
  description: string;
  image: string;
  banner_image: string;
  ordem: number;
  ativa: boolean;
  show_in_menu: boolean;
  show_in_home: boolean;
  seo_title: string;
  seo_description: string;
};

const emptyCategoryForm: CategoryForm = {
  name: "",
  slug: "",
  description: "",
  image: "",
  banner_image: "",
  ordem: 0,
  ativa: true,
  show_in_menu: true,
  show_in_home: false,
  seo_title: "",
  seo_description: "",
};

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function CategoryManager() {
  const [localCategories, setLocalCategories] = useState<Category[]>([]);
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editing, setEditing] = useState<Category | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState<CategoryForm>(emptyCategoryForm);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [dragSlug, setDragSlug] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleteMode, setDeleteMode] = useState<"ask" | "has-products">("ask");
  const [moveTo, setMoveTo] = useState<string>("");
  const [isDeleting, setIsDeleting] = useState(false);

  const reload = async () => {
    const [c, p] = await Promise.all([fetchAllCategories(), fetchProducts()]);
    setLocalCategories(c);
    setProductsList(p);
  };

  useEffect(() => {
    reload().finally(() => setIsLoading(false));
    const channel = supabase
      .channel("admin_categories_refresh")
      .on("postgres_changes", { event: "*", schema: "public", table: "categories" }, () => reload())
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => reload())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const countFor = (slug: string) => productsList.filter((p) => p.category === slug).length;

  const filtered = localCategories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()),
  );

  const openAdd = () => {
    const maxOrdem = localCategories.reduce((m, c) => Math.max(m, c.ordem ?? 0), 0);
    setForm({ ...emptyCategoryForm, ordem: maxOrdem + 1 });
    setEditing(null);
    setIsAdding(true);
  };

  const openEdit = (c: Category) => {
    setForm({
      name: c.name ?? "",
      slug: c.slug,
      description: c.description ?? "",
      image: c.image ?? "",
      banner_image: c.banner_image ?? "",
      ordem: c.ordem ?? 0,
      ativa: c.ativa ?? true,
      show_in_menu: (c as any).show_in_menu ?? false,
      show_in_home: (c as any).show_in_home ?? false,
      seo_title: c.seo_title ?? "",
      seo_description: c.seo_description ?? "",
    });
    setEditing(c);
    setIsAdding(false);
  };

  const closeModal = () => {
    if (isSaving) return;
    setEditing(null);
    setIsAdding(false);
  };

  const uploadTo = async (file: File, key: "image" | "banner_image") => {
    setIsUploading(true);
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data: signed, error: signedError } = await supabase.storage
        .from("product-images")
        .createSignedUrl(fileName, 315360000);
      if (signedError) throw signedError;
      setForm((prev) => ({ ...prev, [key]: signed.signedUrl }));
    } catch (err: any) {
      alert("Erro no upload: " + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await uploadTo(file, "image");
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await uploadTo(file, "banner_image");
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      alert("Nome é obrigatório");
      return;
    }
    setIsSaving(true);
    try {
      const slug = (isAdding ? slugify(form.slug || form.name) : form.slug) || slugify(form.name);
      const payload = {
        name: form.name,
        slug,
        description: form.description || null,
        image: form.image || null,
        banner_image: form.banner_image || null,
        ordem: Number.isFinite(Number(form.ordem)) && Number(form.ordem) > 0
          ? Number(form.ordem)
          : (isAdding ? (localCategories.reduce((m: number, c: Category) => Math.max(m, c.ordem ?? 0), 0) + 1) : 0),
        ativa: form.ativa,
        show_in_menu: form.show_in_menu,
        show_in_home: form.show_in_home,
        seo_title: form.seo_title || null,
        seo_description: form.seo_description || null,
      } as any;
      if (isAdding) {
        const { error } = await supabase.from("categories").insert([payload]);
        if (error) throw error;
      } else if (editing) {
        const { data, error } = await supabase
          .from("categories")
          .update(payload)
          .eq("slug", editing.slug)
          .select("*")
          .single();
        if (error) throw error;
        if (!data || data.name !== payload.name) throw new Error("A categoria não foi gravada no banco.");
      }
      await reload();
      closeModal();
    } catch (err: any) {
      alert("Erro ao salvar: " + (err?.message ?? err));
    } finally {
      setIsSaving(false);
    }
  };

  const askDelete = (c: Category) => {
    const count = countFor(c.slug);
    setDeleteTarget(c);
    setDeleteMode(count > 0 ? "has-products" : "ask");
    setMoveTo("");
  };

  const doDelete = async (
    action: "cancel" | "delete-empty" | "move-then-delete" | "delete-all-products",
  ) => {
    if (!deleteTarget) return;
    if (action === "cancel") {
      setDeleteTarget(null);
      return;
    }
    setIsDeleting(true);
    try {
      if (action === "move-then-delete") {
        if (!moveTo) {
          alert("Selecione a categoria de destino");
          setIsDeleting(false);
          return;
        }
        const { error: upErr } = await supabase
          .from("products")
          .update({ category_slug: moveTo })
          .eq("category_slug", deleteTarget.slug);
        if (upErr) throw upErr;
      } else if (action === "delete-all-products") {
        const { error: delErr } = await supabase
          .from("products")
          .delete()
          .eq("category_slug", deleteTarget.slug);
        if (delErr) throw delErr;
      }
      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("slug", deleteTarget.slug);
      if (error) throw error;
      setDeleteTarget(null);
      await reload();
    } catch (err: any) {
      alert("Erro ao excluir: " + (err?.message ?? err));
    } finally {
      setIsDeleting(false);
    }
  };

  const onDragStart = (slug: string) => setDragSlug(slug);
  const onDragOver = (e: React.DragEvent) => e.preventDefault();
  const onDrop = async (targetSlug: string) => {
    if (!dragSlug || dragSlug === targetSlug) return;
    const ordered = [...localCategories].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
    const fromIdx = ordered.findIndex((c) => c.slug === dragSlug);
    const toIdx = ordered.findIndex((c) => c.slug === targetSlug);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = ordered.splice(fromIdx, 1);
    ordered.splice(toIdx, 0, moved);
    const updates = ordered.map((c, i) => ({ ...c, ordem: i + 1 }));
    setLocalCategories(updates);
    setDragSlug(null);
    try {
      await Promise.all(
        updates.map((c) =>
          supabase.from("categories").update({ ordem: c.ordem }).eq("slug", c.slug),
        ),
      );
    } catch (err: any) {
      alert("Erro ao reordenar: " + (err?.message ?? err));
      await reload();
    }
  };

  const toggleAtiva = async (c: Category) => {
    const newVal = !(c.ativa ?? true);
    setLocalCategories((prev) =>
      prev.map((x) => (x.slug === c.slug ? { ...x, ativa: newVal } : x)),
    );
    const { error } = await supabase
      .from("categories")
      .update({ ativa: newVal })
      .eq("slug", c.slug);
    if (error) {
      alert("Erro: " + error.message);
      await reload();
    }
  };

  if (isLoading) return <Loader2 className="size-8 animate-spin text-primary mx-auto" />;

  const sorted = [...filtered].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-3xl">Gerenciar Categorias</h2>
        <button
          type="button"
          onClick={openAdd}
          className="flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90"
        >
          <Plus className="size-4" /> Nova Categoria
        </button>
      </div>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Pesquisar por nome..."
        className="w-full max-w-sm rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
      />

      <div className="grid gap-4">
        {sorted.map((c) => {
          const count = countFor(c.slug);
          const ativa = c.ativa ?? true;
          return (
            <div
              key={c.slug}
              draggable
              onDragStart={() => onDragStart(c.slug)}
              onDragOver={onDragOver}
              onDrop={() => onDrop(c.slug)}
              className={`flex items-center gap-4 rounded-2xl border border-border bg-card p-4 ${dragSlug === c.slug ? "opacity-50" : ""}`}
            >
              <div className="cursor-grab text-muted-foreground select-none" title="Arraste para reordenar">⋮⋮</div>
              {c.image ? (
                <img src={getImageUrl(c.image)} alt={c.name} className="size-14 rounded-lg object-cover" />
              ) : (
                <div className="flex size-14 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                  <ImageIcon className="size-5" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h4 className="font-serif text-xl truncate">
                  {c.name} <span className="text-sm text-muted-foreground">({count})</span>
                </h4>
                <p className="text-sm text-muted-foreground truncate">{c.description}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleAtiva(c)}
                className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${ativa ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"}`}
                title="Alternar status"
              >
                <span className={`size-2 rounded-full ${ativa ? "bg-emerald-500" : "bg-muted-foreground"}`} />
                {ativa ? "Ativa" : "Inativa"}
              </button>
              <button
                type="button"
                onClick={() => openEdit(c)}
                aria-label={`Editar ${c.name}`}
                className="flex size-9 items-center justify-center rounded-full border border-border transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <Pencil className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => askDelete(c)}
                aria-label={`Excluir ${c.name}`}
                className="flex size-9 items-center justify-center rounded-full border border-border transition-colors hover:bg-destructive hover:text-destructive-foreground"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          );
        })}
        {sorted.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhuma categoria encontrada.</p>
        )}
      </div>

      {(editing || isAdding) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-card p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-serif text-2xl">
                {isAdding ? "Nova categoria" : "Editar categoria"}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="flex size-8 items-center justify-center rounded-full hover:bg-secondary"
                aria-label="Fechar"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium">Nome</label>
                <input
                  value={form.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value,
                      slug: isAdding ? slugify(e.target.value) : form.slug,
                    })
                  }
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium">Slug</label>
                <input
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
                  disabled={!isAdding}
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm disabled:opacity-60"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium">Descrição</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3}
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium">Imagem de capa</label>
                <div className="flex items-center gap-3">
                  {form.image && (
                    <img src={getImageUrl(form.image)} alt="" className="size-16 rounded-lg object-cover" />
                  )}
                  <div className="relative">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUpload}
                      className="absolute inset-0 cursor-pointer opacity-0"
                      disabled={isUploading}
                    />
                    <button
                      type="button"
                      className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm font-medium hover:bg-secondary/80"
                    >
                      {isUploading ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                      Upload
                    </button>
                  </div>
                  {form.image && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, image: "" })}
                      className="text-xs text-muted-foreground hover:text-destructive"
                    >
                      Remover
                    </button>
                  )}
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium">Imagem de Capa (Banner)</label>
                <p className="mb-2 text-xs text-muted-foreground">Imagem de fundo exibida no topo da página desta categoria. Se vazio, usa a imagem padrão.</p>
                {form.banner_image && (
                  <div className="mb-3 overflow-hidden rounded-lg border border-border">
                    <img src={getImageUrl(form.banner_image)} alt="" className="h-32 w-full object-cover" />
                  </div>
                )}
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBannerUpload}
                      className="absolute inset-0 cursor-pointer opacity-0"
                      disabled={isUploading}
                    />
                    <button
                      type="button"
                      className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm font-medium hover:bg-secondary/80"
                    >
                      {isUploading ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                      {form.banner_image ? "Alterar imagem" : "Upload"}
                    </button>
                  </div>
                  {form.banner_image && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, banner_image: "" })}
                      className="text-xs text-muted-foreground hover:text-destructive"
                    >
                      Remover
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Ordem de exibição</label>
                <input
                  type="number"
                  value={form.ordem}
                  onChange={(e) => setForm({ ...form, ordem: Number(e.target.value) })}
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Status</label>
                <label className="flex items-center gap-2 rounded-lg border border-input px-3 py-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.ativa}
                    onChange={(e) => setForm({ ...form, ativa: e.target.checked })}
                  />
                  {form.ativa ? "Ativa" : "Inativa"}
                </label>
              </div>
              <div className="sm:col-span-2 grid gap-2 sm:grid-cols-2 pt-2 border-t border-border">
                <label className="flex items-center gap-2 rounded-lg border border-input px-3 py-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.show_in_menu}
                    onChange={(e) => setForm({ ...form, show_in_menu: e.target.checked })}
                  />
                  Mostrar no Menu superior
                </label>
                <label className="flex items-center gap-2 rounded-lg border border-input px-3 py-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.show_in_home}
                    onChange={(e) => setForm({ ...form, show_in_home: e.target.checked })}
                  />
                  Mostrar na Home
                </label>
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-border">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">SEO (opcional)</p>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium">Título SEO</label>
                <input
                  value={form.seo_title}
                  onChange={(e) => setForm({ ...form, seo_title: e.target.value })}
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium">Descrição SEO</label>
                <textarea
                  value={form.seo_description}
                  onChange={(e) => setForm({ ...form, seo_description: e.target.value })}
                  rows={2}
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeModal}
                disabled={isSaving}
                className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-secondary"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
              >
                {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => !isDeleting && setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-card p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {deleteMode === "ask" ? (
              <>
                <h3 className="font-serif text-xl mb-2">Excluir categoria</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Tem certeza que deseja excluir a categoria <strong>{deleteTarget.name}</strong>?
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => doDelete("cancel")}
                    className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-secondary"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => doDelete("delete-empty")}
                    className="flex items-center gap-2 rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:opacity-90"
                  >
                    {isDeleting ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                    Excluir
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 className="font-serif text-xl mb-2">Categoria com produtos</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Existem <strong>{countFor(deleteTarget.slug)}</strong> produto(s) vinculado(s) a{" "}
                  <strong>{deleteTarget.name}</strong>. Escolha uma ação:
                </p>
                <div className="space-y-3">
                  <div className="rounded-lg border border-border p-3">
                    <label className="block text-sm font-medium mb-2">Mover produtos para outra categoria</label>
                    <select
                      value={moveTo}
                      onChange={(e) => setMoveTo(e.target.value)}
                      className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm mb-2"
                    >
                      <option value="">— selecione —</option>
                      {localCategories
                        .filter((c) => c.slug !== deleteTarget.slug)
                        .map((c) => (
                          <option key={c.slug} value={c.slug}>
                            {c.name}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      disabled={isDeleting || !moveTo}
                      onClick={() => doDelete("move-then-delete")}
                      className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
                    >
                      Mover e excluir
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => {
                      if (confirm(`Excluir os ${countFor(deleteTarget.slug)} produto(s) e a categoria?`)) {
                        doDelete("delete-all-products");
                      }
                    }}
                    className="w-full rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:opacity-90 disabled:opacity-50"
                  >
                    Excluir todos os produtos e a categoria
                  </button>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => doDelete("cancel")}
                    className="w-full rounded-lg border border-border px-4 py-2 text-sm hover:bg-secondary"
                  >
                    Cancelar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


function SiteManager() {
  const [settings, setSettings] = useState<any>({});
  const [localProducts, setLocalProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});

  useEffect(() => {
    Promise.all([fetchSiteSettings(), fetchProducts()]).then(([s, p]) => {
      setSettings(s);
      setLocalProducts(p);
    }).finally(() => setIsLoading(false));
  }, []);

  const handleSave = async (key: string, value: any) => {
    setIsSaving(true);
    try {
      const now = new Date().toISOString();
      await updateSiteSetting(key, value);
      await updateSiteSetting(`${key}_updated_at`, now);
      setSettings((prev: any) => ({ 
        ...prev, 
        [key]: value,
        [`${key}_updated_at`]: now
      }));
      alert("Configuração salva com sucesso!");
    } catch (err: any) {
      alert("Erro ao salvar: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, settingKey: string, field: string = "image") => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Separate upload key logic to avoid collisions
    const uploadKey = settingKey === "category_images" ? `cat_${field}` : settingKey === "about" ? "about_image" : `hero_${field}`;
    console.log(`[Admin Debug] Starting upload for ${uploadKey}`, { file: file.name, size: file.size });

    setIsUploading(uploadKey);
    setUploadProgress(prev => ({ ...prev, [uploadKey]: 0 }));

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(filePath, file);
      
      if (uploadError) {
        console.error(`[Admin Debug] Upload failed for ${uploadKey}:`, uploadError);
        throw uploadError;
      }

      // Generate a long-lived signed URL (10 years) to ensure accessibility
      const { data: signedData, error: signedError } = await supabase.storage
        .from("product-images")
        .createSignedUrl(filePath, 315360000); // 10 years in seconds

      if (signedError) {
        console.error(`[Admin Debug] Signed URL generation failed for ${uploadKey}:`, signedError);
        throw signedError;
      }

      const imageUrl = signedData.signedUrl;

      console.log(`[Admin Debug] File uploaded successfully for ${uploadKey}. Signed URL:`, imageUrl);
      
      if (!imageUrl) throw new Error("Erro ao gerar URL assinada");
      
      const now = new Date().toISOString();

      if (settingKey === "category_images") {
        // FETCH FRESH DATA to prevent overwriting settings changed in other tabs or parallel updates
        const { data: freshData } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "category_images")
          .single();

        const currentImages = freshData?.value || settings.category_images || {};
        const nextCategoryImages = { ...currentImages, [field]: imageUrl };
        
        console.log(`[Admin Debug] Saving category_images to DB. Key: ${field}, Value: ${imageUrl}`);
        
        const { error: saveError } = await supabase
          .from("site_settings")
          .upsert({ key: "category_images", value: nextCategoryImages }, { onConflict: "key" });
          
        if (saveError) throw saveError;

        await updateSiteSetting("category_images_updated_at", now);
        
        setSettings((prev: any) => ({
          ...prev,
          category_images: nextCategoryImages,
          category_images_updated_at: now
        }));
      } else if (settingKey === "about") {
        const { data: freshAboutData } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "about")
          .single();

        const currentAbout = freshAboutData?.value || settings.about || {};
        const nextAbout = { ...currentAbout, image: imageUrl };
        
        await updateSiteSetting("about", nextAbout);
        await updateSiteSetting("about_updated_at", now);
        
        setSettings((prev: any) => ({
          ...prev,
          about: nextAbout,
          about_updated_at: now
        }));
      } else if (settingKey === "about_craft") {
        const { data: freshAboutData } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "about")
          .single();

        const currentAbout = freshAboutData?.value || settings.about || {};
        const nextAbout = { ...currentAbout, craft_image: imageUrl };
        
        await updateSiteSetting("about", nextAbout);
        await updateSiteSetting("about_updated_at", now);
        
        setSettings((prev: any) => ({
          ...prev,
          about: nextAbout,
          about_updated_at: now
        }));
      } else if (settingKey === "hero") {

        // FETCH FRESH DATA for hero
        const { data: freshHeroData } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "hero")
          .single();

        const currentHero = freshHeroData?.value || settings.hero || {};
        const nextHero = { ...currentHero, [field]: imageUrl };
        
        await updateSiteSetting("hero", nextHero);
        await updateSiteSetting("hero_updated_at", now);
        
        setSettings((prev: any) => ({
          ...prev,
          hero: nextHero,
          hero_updated_at: now
        }));
      }
      
      setUploadProgress(prev => ({ ...prev, [uploadKey]: 100 }));
      alert("Foto enviada e salva com sucesso!");
      
    } catch (err: any) {
      console.error(`[Admin Debug] CRITICAL ERROR in handleImageUpload for ${uploadKey}:`, err);
      alert("Erro no processo: " + err.message);
    } finally {
      setTimeout(() => {
        setIsUploading(null);
      }, 500);
    }
  };


  if (isLoading) return <Loader2 className="size-8 animate-spin text-primary mx-auto" />;

  const hero = settings.hero || {};
  const sections = settings.home_sections || {};
  const about = settings.about || {};

  return (
    <div className="space-y-10 pb-10">
      <section className="space-y-4 rounded-2xl border-2 border-whatsapp/40 bg-whatsapp/5 p-6">
        <div>
          <h3 className="font-serif text-2xl">📱 WhatsApp para Receber Pedidos</h3>
          <p className="text-sm text-muted-foreground italic mt-1">
            Número que receberá os pedidos do site (botão "Finalizar pedido"). Digite apenas números, com código do país e DDD. Ex.: <strong>5551991579017</strong>
          </p>
        </div>
        <div className="space-y-1.5 max-w-md">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Número (somente dígitos)</label>
          <input
            value={settings.orders?.whatsapp || ""}
            onChange={(e) => setSettings({ ...settings, orders: { ...(settings.orders || {}), whatsapp: e.target.value.replace(/\D/g, "") } })}
            placeholder="5551991579017"
            className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <button
          onClick={async () => {
            await handleSave("orders", settings.orders);
          }}


          disabled={isSaving}
          className="flex items-center gap-2 rounded-full bg-whatsapp px-6 py-2 text-sm font-medium text-whatsapp-foreground hover:opacity-90"
        >
          <Save className="size-4" /> Salvar Número de Pedidos
        </button>
      </section>

      <section className="space-y-6 rounded-2xl border border-border bg-card p-6">
        <h3 className="font-serif text-2xl">Página Sobre (Dona e Biografia)</h3>
        <p className="text-sm text-muted-foreground italic">Informações que aparecem na página Sobre nós.</p>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Título da Biografia</label>
              <input
                value={about.bio_title || ""}
                onChange={(e) => setSettings({ ...settings, about: { ...about, bio_title: e.target.value } })}
                className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Ex: Conheça a Elisângela"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Biografia da Dona</label>
              <textarea
                value={about.bio_text || ""}
                onChange={(e) => setSettings({ ...settings, about: { ...about, bio_text: e.target.value } })}
                rows={6}
                className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Conte a história da dona da floricultura..."
              />
            </div>
          </div>
          <div className="space-y-4">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Foto da Dona</label>
            <div className="flex flex-col gap-4">
              {about.image && (
                <div className="aspect-[4/5] w-48 overflow-hidden rounded-xl border border-border bg-secondary">
                  <img src={getImageUrl(about.image, settings.about_updated_at)} alt="" className="size-full object-cover" />
                </div>
              )}
              <div className="relative w-48">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, "about")}
                  className="absolute inset-0 cursor-pointer opacity-0"
                  disabled={!!isUploading}
                />
                <button className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border py-4 hover:bg-secondary text-xs font-medium">
                  {isUploading === "about_image" ? <Loader2 className="size-4 animate-spin" /> : <ImageIcon className="size-4" />}
                  {about.image ? "Trocar Foto" : "Enviar Foto"}
                </button>
              </div>
            </div>
          </div>
        </div>
        <button
          onClick={async () => {
            await handleSave("about", about);
          }}
          disabled={isSaving}
          className="flex items-center gap-2 rounded-full bg-primary px-8 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Salvar Biografia
        </button>
      </section>



      <section className="space-y-6 rounded-2xl border border-border bg-card p-6">

        <h3 className="font-serif text-2xl">Banner Principal (Hero)</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Frase Pequena</label>
            <input
              value={hero.tagline || ""}
              onChange={(e) => setSettings({ ...settings, hero: { ...hero, tagline: e.target.value } })}
              className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Texto do Botão</label>
            <input
              value={hero.ctaText || ""}
              onChange={(e) => setSettings({ ...settings, hero: { ...hero, ctaText: e.target.value } })}
              className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="sm:col-span-2 space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Título Principal</label>
            <textarea
              value={hero.title || ""}
              onChange={(e) => setSettings({ ...settings, hero: { ...hero, title: e.target.value } })}
              rows={2}
              className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="sm:col-span-2 space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Descrição</label>
            <textarea
              value={hero.description || ""}
              onChange={(e) => setSettings({ ...settings, hero: { ...hero, description: e.target.value } })}
              rows={3}
              className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="sm:col-span-2 space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Imagem de Fundo</label>
            <div className="flex items-center gap-4">
              {hero.image && (
                <div className="size-20 overflow-hidden rounded-lg border border-border">
                  <img 
                    src={getImageUrl(hero.image, settings.hero_updated_at)} 
                    alt="" 
                    className="size-full object-cover" 
                    onLoad={(e) => console.log("[Admin Debug] Hero Preview Final SRC:", (e.target as HTMLImageElement).src)}
                    onError={(e) => console.error("[Admin Debug] Hero Preview Error for:", (e.target as HTMLImageElement).src)}
                  />
                </div>
              )}
              <div className="relative flex-1">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, "hero")}
                  className="absolute inset-0 cursor-pointer opacity-0"
                  disabled={!!isUploading}
                />
                <div className="space-y-2">
                  <button className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border py-4 hover:bg-secondary">
                    {isUploading === "hero_image" ? <Loader2 className="size-4 animate-spin" /> : <ImageIcon className="size-4" />}
                    Alterar Imagem
                  </button>
                  {isUploading === "hero_image" && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div 
                        className="h-full bg-primary transition-all duration-300" 
                        style={{ width: `${uploadProgress["hero_image"] || 0}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <button
            onClick={async () => {
              await handleSave("hero", hero);
            }}
            disabled={isSaving}
            className="flex items-center justify-center gap-2 rounded-full bg-primary px-8 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            Salvar Textos do Banner
          </button>
          <div className="flex items-center gap-2 rounded-lg bg-primary/5 p-3 text-xs text-primary italic">
            A imagem é salva automaticamente após o upload. Use o botão acima para salvar os textos.
          </div>
        </div>
      </section>

      <section className="space-y-6 rounded-2xl border border-border bg-card p-6">
        <h3 className="font-serif text-2xl">Títulos das Seções</h3>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-4">
            <h4 className="text-sm font-bold border-b pb-1">Categorias</h4>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-muted-foreground">Subtítulo</label>
              <input value={sections.categories_subtitle || ""} onChange={(e) => setSettings({...settings, home_sections: {...sections, categories_subtitle: e.target.value}})} className="w-full rounded-lg border border-input px-3 py-2 text-sm" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-muted-foreground">Título</label>
              <input value={sections.categories_title || ""} onChange={(e) => setSettings({...settings, home_sections: {...sections, categories_title: e.target.value}})} className="w-full rounded-lg border border-input px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="space-y-4">
            <h4 className="text-sm font-bold border-b pb-1">Destaques</h4>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-muted-foreground">Subtítulo</label>
              <input value={sections.featured_subtitle || ""} onChange={(e) => setSettings({...settings, home_sections: {...sections, featured_subtitle: e.target.value}})} className="w-full rounded-lg border border-input px-3 py-2 text-sm" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-muted-foreground">Título</label>
              <input value={sections.featured_title || ""} onChange={(e) => setSettings({...settings, home_sections: {...sections, featured_title: e.target.value}})} className="w-full rounded-lg border border-input px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="sm:col-span-2 space-y-4">
            <h4 className="text-sm font-bold border-b pb-1">Como Funciona</h4>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-muted-foreground">Subtítulo</label>
              <input value={sections.how_it_works_subtitle || ""} onChange={(e) => setSettings({...settings, home_sections: {...sections, how_it_works_subtitle: e.target.value}})} className="w-full rounded-lg border border-input px-3 py-2 text-sm" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-muted-foreground">Título</label>
              <input value={sections.how_it_works_title || ""} onChange={(e) => setSettings({...settings, home_sections: {...sections, how_it_works_title: e.target.value}})} className="w-full rounded-lg border border-input px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="sm:col-span-2 space-y-4">
            <h4 className="text-sm font-bold border-b pb-1">Passos do "Como Funciona"</h4>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { n: "01", key: "step1" },
                { n: "02", key: "step2" },
                { n: "03", key: "step3" },
              ].map((s) => (
                <div key={s.n} className="space-y-2 border rounded-lg p-3">
                  <span className="text-xs font-bold text-primary">{s.n}</span>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-muted-foreground">Título</label>
                    <input 
                      value={sections[s.key]?.t || ""} 
                      onChange={(e) => setSettings({...settings, home_sections: {...sections, [s.key]: {...(sections[s.key] || {}), t: e.target.value}}})} 
                      className="w-full rounded border px-2 py-1 text-xs" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-muted-foreground">Descrição</label>
                    <textarea 
                      value={sections[s.key]?.d || ""} 
                      onChange={(e) => setSettings({...settings, home_sections: {...sections, [s.key]: {...(sections[s.key] || {}), d: e.target.value}}})} 
                      rows={2}
                      className="w-full rounded border px-2 py-1 text-xs" 
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <button
          onClick={async () => {
            await handleSave("home_sections", sections);
          }}


          disabled={isSaving}
          className="flex items-center gap-2 rounded-full bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          <Save className="size-4" /> Salvar Títulos
        </button>
      </section>

      <section className="space-y-3 rounded-2xl border border-dashed border-border bg-card p-6">
        <h3 className="font-serif text-2xl">Configurações das Categorias</h3>
        <p className="text-sm text-muted-foreground">
          Nome, descrição, imagem de capa e banner de cada categoria agora ficam em <strong>Categorias</strong>. As alterações refletem automaticamente na Home, no Menu Superior, na página da categoria e no cadastro de produtos.
        </p>
      </section>



      <section className="space-y-6 rounded-2xl border border-border bg-card p-6">
        <h3 className="font-serif text-2xl">Produtos em Destaque (Os Mais Pedidos)</h3>
        <p className="text-sm text-muted-foreground italic">Selecione até 4 produtos para aparecerem na página inicial.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(settings.featured_products || []).map((slug: string, index: number) => {
            const product = localProducts.find(p => p.slug === slug);
            return (
              <div key={slug} className="relative group rounded-xl border border-border p-3 bg-secondary/20">
                <button 
                  onClick={() => {
                    const newFeatured = [...(settings.featured_products || [])];
                    newFeatured.splice(index, 1);
                    handleSave("featured_products", newFeatured);
                  }}
                  className="absolute -top-2 -right-2 z-10 size-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow-sm hover:scale-110 transition-transform"
                >
                  <X className="size-3" />
                </button>
                <div className="aspect-square rounded-lg overflow-hidden mb-2">
                  <img src={getImageUrl(product?.image || "", product?.updatedAt)} alt="" className="size-full object-cover" />
                </div>
                <p className="text-xs font-medium truncate">{product?.name || "Produto não encontrado"}</p>
              </div>
            );
          })}
          {(settings.featured_products || []).length < 4 && (
            <div className="relative">
              <select 
                onChange={(e) => {
                  if (!e.target.value) return;
                  const newFeatured = [...(settings.featured_products || []), e.target.value];
                  handleSave("featured_products", newFeatured);
                  e.target.value = "";
                }}
                className="w-full aspect-square rounded-xl border-2 border-dashed border-border flex items-center justify-center bg-transparent hover:bg-secondary/50 transition-colors cursor-pointer text-xs font-medium text-muted-foreground appearance-none text-center px-2"
              >
                <option value="">+ Adicionar Destaque</option>
                {localProducts
                  .filter(p => !(settings.featured_products || []).includes(p.slug))
                  .map(p => (
                    <option key={p.slug} value={p.slug}>{p.name}</option>
                  ))
                }
              </select>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-6 rounded-2xl border border-border bg-card p-6">
        <h3 className="font-serif text-2xl">Destaques (Benefícios)</h3>
        <p className="text-sm text-muted-foreground italic">Aqueles 4 ícones que aparecem logo abaixo do texto principal do banner. Deixe em branco para ocultar o item.</p>
        <div className="grid gap-6 sm:grid-cols-2">
          {[
            { id: 1, label: "Benefício 1", key: "benefit1", icon: <Truck className="size-4 text-accent" /> },
            { id: 2, label: "Benefício 2", key: "benefit2", icon: <Heart className="size-4 text-accent" /> },
            { id: 3, label: "Benefício 3", key: "benefit3", icon: <Sparkles className="size-4 text-accent" /> },
            { id: 4, label: "Benefício 4", key: "benefit4", icon: <Clock className="size-4 text-accent" /> },
          ].map((b) => (
            <div key={b.id} className="space-y-2 rounded-xl border border-border/50 bg-secondary/10 p-4">
              <div className="flex items-center gap-2">
                {b.icon}
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{b.label}</label>
              </div>
              <input
                value={settings.benefits?.[b.key] || ""}
                onChange={(e) => setSettings({ 
                  ...settings, 
                  benefits: { ...(settings.benefits || {}), [b.key]: e.target.value } 
                })}
                className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                placeholder={
                  b.id === 1 ? "Entrega no mesmo dia" :
                  b.id === 2 ? "Montado à mão" :
                  b.id === 3 ? "Flores frescas" : "Atendimento 8h–19h"
                }
              />
            </div>
          ))}
        </div>
        <button
          onClick={() => handleSave("benefits", settings.benefits)}
          disabled={isSaving}
          className="flex items-center gap-2 rounded-full bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          <Save className="size-4" /> Salvar Benefícios
        </button>
      </section>

      <section className="space-y-6 rounded-2xl border border-border bg-card p-6">
        <h3 className="font-serif text-2xl">Atendimento e WhatsApp</h3>
        <p className="text-sm text-muted-foreground italic">Configure a mensagem automática que o cliente envia ao clicar nos botões.</p>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Mensagem Padrão do WhatsApp</label>
            <textarea
              value={settings.whatsapp_message || ""}
              onChange={(e) => setSettings({ ...settings, whatsapp_message: e.target.value })}
              rows={3}
              className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Olá Elisângela! Estou no site da La Rosa's e preciso de mais informações."
            />
            <p className="text-[10px] text-muted-foreground">Esta mensagem será preenchida automaticamente no WhatsApp do cliente.</p>
          </div>
          <button
            onClick={() => handleSave("whatsapp_message", settings.whatsapp_message)}
            disabled={isSaving}
            className="flex items-center gap-2 rounded-full bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <Save className="size-4" /> Salvar Mensagem
          </button>
        </div>
      </section>

      <section className="space-y-6 rounded-2xl border border-border bg-card p-6">
        <h3 className="font-serif text-2xl">Informações de Entrega e Garantia</h3>
        <p className="text-sm text-muted-foreground italic">Estes textos aparecem em todos os produtos.</p>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-4 border rounded-xl p-4">
            <h4 className="font-bold text-sm">Item 1 (Entrega)</h4>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-muted-foreground">Etiqueta (Label)</label>
              <input 
                value={settings.product_info?.delivery_label || "Entrega"} 
                onChange={(e) => setSettings({...settings, product_info: {...(settings.product_info || {}), delivery_label: e.target.value}})} 
                className="w-full rounded-lg border border-input px-3 py-2 text-sm" 
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-muted-foreground">Texto</label>
              <input 
                value={settings.product_info?.delivery_text || "mesmo dia em Canoas (pedidos até 14h)."} 
                onChange={(e) => setSettings({...settings, product_info: {...(settings.product_info || {}), delivery_text: e.target.value}})} 
                className="w-full rounded-lg border border-input px-3 py-2 text-sm" 
              />
            </div>
          </div>
          <div className="space-y-4 border rounded-xl p-4">
            <h4 className="font-bold text-sm">Item 2 (Pagamento)</h4>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-muted-foreground">Etiqueta (Label)</label>
              <input 
                value={settings.product_info?.payment_label || "Pagamento"} 
                onChange={(e) => setSettings({...settings, product_info: {...(settings.product_info || {}), payment_label: e.target.value}})} 
                className="w-full rounded-lg border border-input px-3 py-2 text-sm" 
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-muted-foreground">Texto</label>
              <input 
                value={settings.product_info?.payment_text || "a combinar via WhatsApp após o pedido."} 
                onChange={(e) => setSettings({...settings, product_info: {...(settings.product_info || {}), payment_text: e.target.value}})} 
                className="w-full rounded-lg border border-input px-3 py-2 text-sm" 
              />
            </div>
          </div>
          <div className="space-y-4 border rounded-xl p-4">
            <h4 className="font-bold text-sm">Item 3 (Frescor)</h4>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-muted-foreground">Etiqueta (Label)</label>
              <input 
                value={settings.product_info?.freshness_label || "Frescor"} 
                onChange={(e) => setSettings({...settings, product_info: {...(settings.product_info || {}), freshness_label: e.target.value}})} 
                className="w-full rounded-lg border border-input px-3 py-2 text-sm" 
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-muted-foreground">Texto</label>
              <input 
                value={settings.product_info?.freshness_text || "garantia de 7 dias."} 
                onChange={(e) => setSettings({...settings, product_info: {...(settings.product_info || {}), freshness_text: e.target.value}})} 
                className="w-full rounded-lg border border-input px-3 py-2 text-sm" 
              />
            </div>
          </div>
          <div className="space-y-4 border rounded-xl p-4">
            <h4 className="font-bold text-sm">Item 4 (Cartão)</h4>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-muted-foreground">Etiqueta (Label)</label>
              <input 
                value={settings.product_info?.card_label || "Cartão"} 
                onChange={(e) => setSettings({...settings, product_info: {...(settings.product_info || {}), card_label: e.target.value}})} 
                className="w-full rounded-lg border border-input px-3 py-2 text-sm" 
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-muted-foreground">Texto</label>
              <input 
                value={settings.product_info?.card_text || "mensagem escrita à mão sem custo."} 
                onChange={(e) => setSettings({...settings, product_info: {...(settings.product_info || {}), card_text: e.target.value}})} 
                className="w-full rounded-lg border border-input px-3 py-2 text-sm" 
              />
            </div>
          </div>
          <div className="space-y-4 border rounded-xl p-4">
            <h4 className="font-bold text-sm">Etiqueta de Categoria (Página Categoria)</h4>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-muted-foreground">Texto da Etiqueta</label>
              <input 
                value={settings.product_info?.category_label || "Categoria"} 
                onChange={(e) => setSettings({...settings, product_info: {...(settings.product_info || {}), category_label: e.target.value}})} 
                className="w-full rounded-lg border border-input px-3 py-2 text-sm" 
                placeholder="Ex: CATEGORIA ou COLEÇÃO"
              />
            </div>
            <p className="text-[10px] text-muted-foreground italic">Este texto aparece acima do título na página de cada categoria.</p>
          </div>
        </div>
        <button
          onClick={async () => {
            await handleSave("product_info", settings.product_info);
          }}
          disabled={isSaving}
          className="flex items-center gap-2 rounded-full bg-primary px-8 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Salvar Informações
        </button>
      </section>

      <section className="space-y-6 rounded-2xl border border-border bg-card p-6">


        <h3 className="font-serif text-2xl">Rodapé e Contatos</h3>
        <p className="text-sm text-muted-foreground italic">Informações de contato que aparecem em todo o site.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Texto Sobre a Floricultura</label>
            <textarea
              value={settings.footer?.about || ""}
              onChange={(e) => setSettings({ ...settings, footer: { ...(settings.footer || {}), about: e.target.value } })}
              rows={2}
              className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Telefone/WhatsApp (Exibição: (51) 99999-9999)</label>
            <input
              value={settings.footer?.phone || ""}
              onChange={(e) => setSettings({ ...settings, footer: { ...(settings.footer || {}), phone: e.target.value } })}
              className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">WhatsApp (Apenas Números: 5551999999999)</label>
            <input
              value={settings.footer?.whatsapp || ""}
              onChange={(e) => setSettings({ ...settings, footer: { ...(settings.footer || {}), whatsapp: e.target.value } })}
              className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Horário de Atendimento</label>
            <input
              value={settings.footer?.hours || ""}
              onChange={(e) => setSettings({ ...settings, footer: { ...(settings.footer || {}), hours: e.target.value } })}
              className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Instagram (Exibição: @user)</label>
            <input
              value={settings.footer?.instagram || ""}
              onChange={(e) => setSettings({ ...settings, footer: { ...(settings.footer || {}), instagram: e.target.value } })}
              className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Endereço Completo</label>
            <input
              value={settings.footer?.address || ""}
              onChange={(e) => setSettings({ ...settings, footer: { ...(settings.footer || {}), address: e.target.value } })}
              className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>
        <button
          onClick={() => handleSave("footer", settings.footer)}
          disabled={isSaving}
          className="flex items-center gap-2 rounded-full bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          <Save className="size-4" /> Salvar Rodapé
        </button>
      </section>

      <GoogleAdsSection
        initial={settings.google_ads_id || ""}
        isSaving={isSaving}
        onSave={(v) => handleSave("google_ads_id", v)}
      />

      <WhatsappCatalogAnalyzer />

    </div>
  );
}

function WhatsappCatalogAnalyzer() {
  const analyze = useServerFn(analyzeWhatsappCatalog);
  const [url, setUrl] = useState("https://wa.me/c/555191579017");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<CatalogAnalysisReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setReport(null);
    setLoading(true);
    try {
      const r = await analyze({ data: { url: url.trim() } });
      setReport(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  const Yes = () => <span className="font-bold text-emerald-600">SIM</span>;
  const No = () => <span className="font-bold text-destructive">NÃO</span>;

  return (
    <section className="rounded-2xl border border-border bg-card p-6 space-y-4">
      <div>
        <h3 className="font-serif text-2xl">Analisador de Catálogo WhatsApp</h3>
        <p className="text-sm text-muted-foreground">
          POC de viabilidade técnica. Não importa, não salva — apenas verifica o que é possível extrair de um link público <code>wa.me/c/...</code>.
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://wa.me/c/555191579017"
          className="flex-1 rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <button
          onClick={submit}
          disabled={loading || !url.trim()}
          className="flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
          Analisar
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {report && (
        <div className="space-y-4 rounded-xl border border-border bg-background p-4 text-sm">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div><span className="text-muted-foreground">Catálogo acessível: </span>{report.reachable && !report.isErrorPage ? <Yes /> : <No />}</div>
            <div><span className="text-muted-foreground">HTTP: </span><span className="font-mono">{report.httpStatus ?? "—"}</span></div>
            <div><span className="text-muted-foreground">Produtos encontrados: </span><span className="font-bold">{report.productsFound}</span></div>
            <div><span className="text-muted-foreground">Tempo: </span><span className="font-mono">{report.durationMs} ms</span></div>
          </div>

          <div className="border-t border-border pt-3">
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Campos extraíveis</div>
            <ul className="grid grid-cols-2 gap-y-1 sm:grid-cols-5">
              <li>Nome: {report.fields.name ? <Yes /> : <No />}</li>
              <li>Preço: {report.fields.price ? <Yes /> : <No />}</li>
              <li>Descrição: {report.fields.description ? <Yes /> : <No />}</li>
              <li>Imagem: {report.fields.image ? <Yes /> : <No />}</li>
              <li>Link: {report.fields.link ? <Yes /> : <No />}</li>
            </ul>
          </div>

          {report.limitations.length > 0 && (
            <div className="border-t border-border pt-3">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Limitações encontradas</div>
              <ul className="list-disc space-y-1 pl-5">
                {report.limitations.map((l, i) => <li key={i}>{l}</li>)}
              </ul>
            </div>
          )}

          {report.alternatives.length > 0 && (
            <div className="border-t border-border pt-3">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Alternativas oficiais da Meta</div>
              <ul className="list-disc space-y-1 pl-5">
                {report.alternatives.map((a, i) => <li key={i}>{a}</li>)}
              </ul>
            </div>
          )}

          {report.rawSnippet && (
            <details className="border-t border-border pt-3">
              <summary className="cursor-pointer text-xs font-bold uppercase tracking-wider text-muted-foreground">Trecho bruto da resposta</summary>
              <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-all rounded bg-muted p-2 font-mono text-xs">{report.rawSnippet}</pre>
            </details>
          )}
        </div>
      )}
    </section>
  );
}

function GoogleAdsSection({ initial, isSaving, onSave }: { initial: string; isSaving: boolean; onSave: (v: string) => void | Promise<void> }) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { setValue(initial); }, [initial]);

  const submit = () => {
    const trimmed = value.trim();
    if (trimmed && !/^AW-\d{6,}$/.test(trimmed)) {
      setError("Formato inválido. Use AW-XXXXXXXXX (apenas números após AW-).");
      return;
    }
    setError(null);
    onSave(trimmed);
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-6 space-y-4">
      <div>
        <h3 className="font-serif text-2xl">Google Ads</h3>
        <p className="text-sm text-muted-foreground">Configure a Tag de rastreamento do Google Ads para todo o site.</p>
      </div>
      <div className="space-y-1.5 max-w-md">
        <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">ID da Tag do Google Ads</label>
        <input
          value={value}
          onChange={(e) => { setValue(e.target.value); setError(null); }}
          placeholder="AW-123456789"
          maxLength={32}
          className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${error ? "border-destructive focus:ring-destructive" : "border-input focus:ring-primary"}`}
        />
        <p className="text-xs text-muted-foreground">Informe o ID da sua Tag do Google Ads (formato AW-XXXXXXXXX). Deixe em branco para desativar.</p>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
      <button
        onClick={submit}
        disabled={isSaving}
        className="flex items-center gap-2 rounded-full bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
      >
        <Save className="size-4" /> Salvar
      </button>
    </section>
  );
}

function ImportManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const router = useRouter();

  useEffect(() => {
    const load = () => fetchCategories().then(setCategories);
    load();
    const channel = supabase
      .channel("admin_import_categories_refresh")
      .on("postgres_changes", { event: "*", schema: "public", table: "categories" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-serif text-3xl">Importar Produtos</h2>
        <p className="text-muted-foreground">Importe o catálogo do WhatsApp via CSV ou Excel.</p>
      </div>
      
      <ProductImporter 
        categories={categories} 
        onComplete={() => {
          router.invalidate();
        }} 
      />
    </div>
  );
}
