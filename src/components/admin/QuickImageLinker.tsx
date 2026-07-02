import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { Loader2, Upload, Search, Undo2, Save, CheckCircle2, ImageIcon, X, Filter, Sparkles, Check, SkipForward, Trash2, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fetchProducts, formatBRL, type Product } from "@/lib/catalog";

type StorageImage = { name: string; path: string; signedUrl: string; createdAt?: string };
type PendingMap = Record<string, string>; // product slug -> image path (or "" to clear)
type HistoryEntry = { slug: string; previous: string | undefined };
type Suggestion = { slug: string; imagePath: string; score: number };
type GalleryFilter = "all" | "used" | "unused" | "orphans";

const BUCKET = "product-images";

// Normaliza para comparação fuzzy (sem acentos, sem extensão, só letras/números)
function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function scoreMatch(productName: string, imageName: string): number {
  const a = normalize(productName);
  const b = normalize(imageName);
  if (!a || !b) return 0;
  const aTokens = a.split(" ").filter((t) => t.length >= 3);
  const bTokens = new Set(b.split(" ").filter((t) => t.length >= 3));
  if (aTokens.length === 0 || bTokens.size === 0) return 0;
  let hits = 0;
  for (const t of aTokens) if (bTokens.has(t)) hits++;
  return hits / aTokens.length;
}

export function QuickImageLinker() {
  const [products, setProducts] = useState<Product[]>([]);
  const [images, setImages] = useState<StorageImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [onlyWithoutPhoto, setOnlyWithoutPhoto] = useState(true);
  const [galleryFilter, setGalleryFilter] = useState<GalleryFilter>("all");
  const [pending, setPending] = useState<PendingMap>({});
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [dragOverSlug, setDragOverSlug] = useState<string | null>(null);
  const [globalDragging, setGlobalDragging] = useState(false);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  // === Fila de sugestões automáticas ===
  // Itens já tratados (permitidos ou pulados) NUNCA voltam a aparecer na sessão.
  const dismissedRef = useRef<Set<string>>(new Set());
  const [, forceRerender] = useState(0);



  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [p, list] = await Promise.all([
        fetchProducts(),
        supabase.storage.from(BUCKET).list("", { limit: 1000, sortBy: { column: "created_at", order: "desc" } }),
      ]);
      setProducts(p);
      const files = (list.data || []).filter((f) => f.name && !f.name.startsWith("."));
      const names = files.map((f) => f.name);
      const createdByName = new Map(files.map((f) => [f.name, (f as any).created_at as string | undefined]));
      // Bucket é privado → gerar signed URLs em lote (1 ano)
      const { data: signed } = await supabase.storage
        .from(BUCKET)
        .createSignedUrls(names, 60 * 60 * 24 * 365);
      const byPath = new Map((signed || []).map((s) => [s.path, s.signedUrl]));
      setImages(names.map((n) => ({ name: n, path: n, signedUrl: byPath.get(n) || "", createdAt: createdByName.get(n) })));
    } catch (err: any) {
      alert("Erro ao carregar: " + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Canonical: storage_path (filename in bucket). pending sempre guarda path.
  const effectiveImage = useCallback(
    (p: Product) => (pending[p.slug] !== undefined ? pending[p.slug] : (p.imagePath || "")),
    [pending]
  );

  // URL pronta para exibir, vinda da galeria (signed URL) com fallback no p.image.
  const imageUrlByPath = useMemo(() => {
    const m = new Map<string, string>();
    images.forEach((i) => m.set(i.path, i.signedUrl));
    return m;
  }, [images]);
  const effectiveImageUrl = useCallback(
    (p: Product) => {
      const path = effectiveImage(p);
      if (!path) return "";
      return imageUrlByPath.get(path) || p.image || "";
    },
    [effectiveImage, imageUrlByPath]
  );


  // Map: path -> product that uses it (effective)
  const productByPath = useMemo(() => {
    const m = new Map<string, Product>();
    products.forEach((p) => {
      const img = effectiveImage(p);
      if (img) m.set(img, p);
    });
    return m;
  }, [products, effectiveImage]);

  const usedImagePaths = useMemo(() => new Set(productByPath.keys()), [productByPath]);

  // Órfãs: produtos cujo image path não existe mais no storage
  const orphanProducts = useMemo(() => {
    const storagePaths = new Set(images.map((i) => i.path));
    return products.filter((p) => {
      const img = effectiveImage(p);
      return img && !storagePaths.has(img);
    });
  }, [products, images, effectiveImage]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => (onlyWithoutPhoto ? !effectiveImage(p) : true))
      .filter((p) => (search ? p.name.toLowerCase().includes(search.toLowerCase()) : true))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products, onlyWithoutPhoto, search, effectiveImage]);

  const filteredImages = useMemo(() => {
    return images.filter((img) => {
      const used = usedImagePaths.has(img.path);
      if (galleryFilter === "used") return used;
      if (galleryFilter === "unused") return !used;
      if (galleryFilter === "orphans") return false; // órfãs aparecem em banner separado
      return true;
    });
  }, [images, galleryFilter, usedImagePaths]);

  const stats = useMemo(() => {
    const withPhoto = products.filter((p) => effectiveImage(p)).length;
    return {
      withoutPhoto: products.length - withPhoto,
      withPhoto,
      unusedImages: images.filter((i) => !usedImagePaths.has(i.path)).length,
      usedImages: images.filter((i) => usedImagePaths.has(i.path)).length,
      pendingCount: Object.keys(pending).length,
    };
  }, [products, images, usedImagePaths, pending, effectiveImage]);

  // ===== Sugestões automáticas (fila) =====
  // Recalcula a cada render; itens dispensados (permitidos/pulados) ficam
  // permanentemente no Set e jamais retornam à fila nesta sessão.
  const suggestions: Suggestion[] = useMemo(() => {
    const dismissed = dismissedRef.current;
    const out: Suggestion[] = [];
    for (const p of products) {
      if (effectiveImage(p)) continue; // já tem foto
      if (dismissed.has(`slug:${p.slug}`)) continue; // produto já dispensado
      let best: Suggestion | null = null;
      for (const img of images) {
        if (usedImagePaths.has(img.path)) continue;
        const pairKey = `pair:${p.slug}::${img.path}`;
        if (dismissed.has(pairKey)) continue;
        const score = scoreMatch(p.name, img.name);
        if (score >= 0.5 && (!best || score > best.score)) {
          best = { slug: p.slug, imagePath: img.path, score };
        }
      }
      if (best) out.push(best);
    }
    return out.sort((a, b) => b.score - a.score);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, images, pending, usedImagePaths, effectiveImage]);

  const currentSuggestion = suggestions[0] ?? null;

  const acceptSuggestion = useCallback(() => {
    const s = currentSuggestion;
    if (!s) return;
    // Marca o par como tratado ANTES de associar, para evitar re-sugerir
    // o mesmo par caso o usuário desfaça e o produto volte a "sem foto".
    dismissedRef.current.add(`pair:${s.slug}::${s.imagePath}`);
    dismissedRef.current.add(`slug:${s.slug}`);
    const product = products.find((p) => p.slug === s.slug);
    if (product) {
      const previous = pending[s.slug] !== undefined ? pending[s.slug] : product.image;
      setHistory((h) => [...h, { slug: s.slug, previous }]);
      setPending((prev) => ({ ...prev, [s.slug]: s.imagePath }));
    }
    forceRerender((n) => n + 1);
  }, [currentSuggestion, products, pending]);

  const skipSuggestion = useCallback(() => {
    const s = currentSuggestion;
    if (!s) return;
    // Pular: só dispensa este PAR; o produto pode receber outra sugestão
    // diferente no futuro, mas nunca esta mesma combinação.
    dismissedRef.current.add(`pair:${s.slug}::${s.imagePath}`);
    forceRerender((n) => n + 1);
  }, [currentSuggestion]);



  const selectNextWithoutPhoto = useCallback(
    (afterSlug: string) => {
      const remaining = products
        .filter((p) => !effectiveImage(p) && p.slug !== afterSlug)
        .sort((a, b) => a.name.localeCompare(b.name));
      setSelectedSlug(remaining[0]?.slug || null);
    },
    [products, effectiveImage]
  );

  const associate = useCallback(
    (slug: string, imagePath: string) => {
      const product = products.find((p) => p.slug === slug);
      if (!product) return;
      const previous = pending[slug] !== undefined ? pending[slug] : product.image;
      setHistory((h) => [...h, { slug, previous }]);
      setPending((p) => ({ ...p, [slug]: imagePath }));
      selectNextWithoutPhoto(slug);
    },
    [products, pending, selectNextWithoutPhoto]
  );

  const handleImageClick = (imagePath: string) => {
    if (!selectedSlug) {
      alert("Selecione primeiro um produto à esquerda.");
      return;
    }
    associate(selectedSlug, imagePath);
  };

  const undo = () => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const last = h[h.length - 1];
      setPending((p) => {
        const next = { ...p };
        const product = products.find((x) => x.slug === last.slug);
        if (last.previous === product?.image) {
          delete next[last.slug];
        } else {
          next[last.slug] = last.previous || "";
        }
        return next;
      });
      return h.slice(0, -1);
    });
  };

  const handleUploadFiles = async (files: FileList | File[]) => {
    const arr = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (arr.length === 0) return;
    setUploading(true);
    try {
      const newImages: StorageImage[] = [];
      for (const file of arr) {
        const ext = file.name.split(".").pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await supabase.storage.from(BUCKET).upload(fileName, file);
        if (error) {
          console.error("Upload error", file.name, error);
          continue;
        }
        const { data: s } = await supabase.storage.from(BUCKET).createSignedUrl(fileName, 60 * 60 * 24 * 365);
        newImages.push({ name: fileName, path: fileName, signedUrl: s?.signedUrl || "" });
      }
      setImages((prev) => [...newImages, ...prev]);
    } finally {
      setUploading(false);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) handleUploadFiles(e.target.files);
    e.target.value = "";
  };

  const handleGlobalDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setGlobalDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleUploadFiles(e.dataTransfer.files);
    }
  };

  const handleSaveAll = async () => {
    const entries = Object.entries(pending);
    if (entries.length === 0) {
      alert("Nenhuma alteração pendente.");
      return;
    }
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const results = await Promise.all(
        entries.map(([slug, image]) =>
          supabase.from("products").update({ image, updated_at: now }).eq("slug", slug)
        )
      );
      const errors = results.filter((r) => r.error);
      if (errors.length > 0) {
        alert(`Erros em ${errors.length} produto(s). Veja o console.`);
        errors.forEach((e) => console.error(e.error));
      }
      setProducts((prev) =>
        prev.map((p) =>
          pending[p.slug] !== undefined ? { ...p, image: pending[p.slug], imagePath: pending[p.slug], updatedAt: now } : p
        )
      );
      setPending({});
      setHistory([]);
      alert("Alterações salvas com sucesso!");
    } catch (err: any) {
      alert("Erro ao salvar: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteImage = async (path: string) => {
    const used = usedImagePaths.has(path);
    const msg = used
      ? `Esta imagem está vinculada a um produto. Excluir mesmo assim?\n\n${path}`
      : `Excluir esta imagem do storage?\n\n${path}`;
    if (!confirm(msg)) return;
    const { error } = await supabase.storage.from(BUCKET).remove([path]);
    if (error) {
      alert("Erro ao excluir: " + error.message);
      return;
    }
    setImages((prev) => prev.filter((i) => i.path !== path));
  };

  const handleBulkDeleteUnused = async () => {
    const unused = images.filter((i) => !usedImagePaths.has(i.path));
    if (unused.length === 0) {
      alert("Nenhuma imagem não utilizada.");
      return;
    }
    if (!confirm(`Remover ${unused.length} imagem(ns) não utilizada(s) do storage?`)) return;
    const paths = unused.map((i) => i.path);
    const { error } = await supabase.storage.from(BUCKET).remove(paths);
    if (error) {
      alert("Erro: " + error.message);
      return;
    }
    setImages((prev) => prev.filter((i) => !paths.includes(i.path)));
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div
      className="space-y-4"
      onDragEnter={(e) => {
        if (e.dataTransfer.types.includes("Files")) setGlobalDragging(true);
      }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) e.preventDefault();
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setGlobalDragging(false);
      }}
      onDrop={handleGlobalDrop}
      ref={dropZoneRef}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl">Vinculação Rápida de Imagens</h2>
          <p className="text-sm text-muted-foreground">
            Selecione um produto e clique numa imagem para vincular. Salve em lote ao final.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-medium hover:bg-secondary/80">
            {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
            Enviar várias imagens
            <input type="file" multiple accept="image/*" className="hidden" onChange={handleFileInput} disabled={uploading} />
          </label>
          <button
            onClick={undo}
            disabled={history.length === 0}
            className="flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-medium hover:bg-secondary/80 disabled:opacity-50"
          >
            <Undo2 className="size-4" /> Desfazer ({history.length})
          </button>
          <button
            onClick={handleSaveAll}
            disabled={saving || stats.pendingCount === 0}
            className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            Salvar Todas ({stats.pendingCount})
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Sem foto" value={stats.withoutPhoto} tone="warning" />
        <StatCard label="Com foto" value={stats.withPhoto} tone="success" />
        <StatCard label="Imagens não usadas" value={stats.unusedImages} />
        <StatCard label="Imagens vinculadas" value={stats.usedImages} />
      </div>

      {/* Sugestão automática */}
      {currentSuggestion && (() => {
        const prod = products.find((p) => p.slug === currentSuggestion.slug);
        const img = images.find((i) => i.path === currentSuggestion.imagePath);
        if (!prod || !img) return null;
        return (
          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-primary">
              <Sparkles className="size-4" /> Sugestão ({suggestions.length} restantes)
            </div>
            <div className="flex flex-1 items-center gap-3 min-w-[260px]">
              <img src={img.signedUrl} alt="" className="size-16 rounded-lg object-cover bg-secondary" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{prod.name}</p>
                <p className="text-xs text-muted-foreground truncate">{img.name}</p>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Similaridade: {Math.round(currentSuggestion.score * 100)}%
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={skipSuggestion}
                className="flex items-center gap-1.5 rounded-full bg-secondary px-4 py-2 text-sm font-medium hover:bg-secondary/80"
              >
                <SkipForward className="size-4" /> Pular
              </button>
              <button
                onClick={acceptSuggestion}
                className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                <Check className="size-4" /> Permitir
              </button>
            </div>
          </div>
        );
      })()}


      {globalDragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-primary/10 backdrop-blur-sm">
          <div className="rounded-2xl border-2 border-dashed border-primary bg-card px-8 py-6 text-center">
            <Upload className="mx-auto size-8 text-primary" />
            <p className="mt-2 font-medium">Solte as imagens para enviar</p>
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* LEFT: products */}
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-serif text-lg">Produtos</h3>
            <label className="flex items-center gap-1.5 text-xs">
              <input type="checkbox" checked={onlyWithoutPhoto} onChange={(e) => setOnlyWithoutPhoto(e.target.checked)} />
              <Filter className="size-3" /> Apenas sem foto
            </label>
          </div>
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar produto..."
              className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="max-h-[70vh] space-y-2 overflow-y-auto pr-1">
            {filteredProducts.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Nenhum produto.</p>
            ) : (
              filteredProducts.map((p) => {
                const img = effectiveImage(p);
                const isSelected = selectedSlug === p.slug;
                const isPending = pending[p.slug] !== undefined;
                const isDragOver = dragOverSlug === p.slug;
                return (
                  <button
                    key={p.slug}
                    onClick={() => setSelectedSlug(p.slug)}
                    onDragOver={(e) => {
                      if (e.dataTransfer.types.includes("application/x-image-path")) {
                        e.preventDefault();
                        setDragOverSlug(p.slug);
                      }
                    }}
                    onDragLeave={() => setDragOverSlug((s) => (s === p.slug ? null : s))}
                    onDrop={(e) => {
                      const path = e.dataTransfer.getData("application/x-image-path");
                      setDragOverSlug(null);
                      if (path) {
                        e.preventDefault();
                        associate(p.slug, path);
                      }
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left transition-all ${
                      isSelected ? "border-primary bg-primary/5 ring-2 ring-primary" : "border-border hover:bg-secondary/50"
                    } ${isDragOver ? "ring-2 ring-accent" : ""}`}
                  >
                    <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-secondary">
                      {img ? (
                        <img src={effectiveImageUrl(p)} alt="" className="size-full object-cover" />
                      ) : (
                        <div className="flex size-full items-center justify-center text-muted-foreground">
                          <ImageIcon className="size-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{formatBRL(p.price)}</p>
                    </div>
                    {isPending && (
                      <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold uppercase text-accent-foreground">
                        Pendente
                      </span>
                    )}
                    {img && !isPending && <CheckCircle2 className="size-4 text-green-600" />}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT: images */}
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-serif text-lg">Galeria ({filteredImages.length})</h3>
            <button
              onClick={handleBulkDeleteUnused}
              disabled={stats.unusedImages === 0}
              className="flex items-center gap-1.5 rounded-full bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/20 disabled:opacity-40"
            >
              <Trash2 className="size-3.5" /> Remover não utilizadas ({stats.unusedImages})
            </button>
          </div>

          {/* Filter pills */}
          <div className="mb-3 flex flex-wrap gap-1.5">
            {([
              { id: "all", label: `Todas (${images.length})` },
              { id: "used", label: `Vinculadas (${stats.usedImages})` },
              { id: "unused", label: `Não utilizadas (${stats.unusedImages})` },
              { id: "orphans", label: `Órfãs (${orphanProducts.length})` },
            ] as { id: GalleryFilter; label: string }[]).map((f) => (
              <button
                key={f.id}
                onClick={() => setGalleryFilter(f.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  galleryFilter === f.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-foreground hover:bg-secondary/80"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {galleryFilter === "orphans" && (
            <div className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs">
              <div className="mb-2 flex items-center gap-1.5 font-semibold text-amber-700">
                <AlertTriangle className="size-3.5" /> Produtos com imagem inexistente no storage
              </div>
              {orphanProducts.length === 0 ? (
                <p className="text-muted-foreground">Nenhuma órfã. Tudo certo.</p>
              ) : (
                <ul className="space-y-1">
                  {orphanProducts.map((p) => (
                    <li key={p.slug} className="flex items-center justify-between gap-2">
                      <span className="truncate">{p.name}</span>
                      <code className="truncate text-[10px] text-muted-foreground">{effectiveImage(p)}</code>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {selectedSlug ? (
            <div className="mb-3 flex items-center justify-between rounded-lg bg-primary/10 px-3 py-2 text-xs">
              <span>
                Vinculando para: <strong>{products.find((p) => p.slug === selectedSlug)?.name}</strong>
              </span>
              <button onClick={() => setSelectedSlug(null)} className="text-muted-foreground hover:text-foreground">
                <X className="size-3.5" />
              </button>
            </div>
          ) : (
            <p className="mb-3 rounded-lg bg-secondary px-3 py-2 text-xs text-muted-foreground">
              Selecione um produto à esquerda para começar a vincular.
            </p>
          )}
          <div className="grid max-h-[70vh] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
            {filteredImages.length === 0 ? (
              <p className="col-span-full py-8 text-center text-sm text-muted-foreground">
                {galleryFilter === "orphans"
                  ? "Use os filtros acima para ver as imagens. Órfãs aparecem listadas no painel acima."
                  : 'Nenhuma imagem neste filtro.'}
              </p>
            ) : (
              filteredImages.map((img) => {
                const linkedProduct = productByPath.get(img.path);
                const used = !!linkedProduct;
                const isSelectedForLink = selectedSlug && effectiveImage(products.find((p) => p.slug === selectedSlug)!) === img.path;
                const status: { label: string; cls: string } = isSelectedForLink
                  ? { label: "Selecionada", cls: "bg-primary text-primary-foreground" }
                  : used
                  ? { label: "Vinculada", cls: "bg-green-600 text-white" }
                  : { label: "Não utilizada", cls: "bg-muted text-muted-foreground" };
                const dateStr = img.createdAt ? new Date(img.createdAt).toLocaleDateString("pt-BR") : "";
                return (
                  <div
                    key={img.path}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("application/x-image-path", img.path);
                      e.dataTransfer.effectAllowed = "copy";
                    }}
                    onClick={() => handleImageClick(img.path)}
                    className={`group relative cursor-pointer overflow-hidden rounded-xl border-2 bg-secondary transition-all hover:scale-[1.02] hover:shadow-md ${
                      isSelectedForLink
                        ? "border-primary ring-2 ring-primary"
                        : used
                        ? "border-green-500"
                        : "border-dashed border-border"
                    }`}
                    title={img.name}
                  >
                    <div className="aspect-square">
                      <img
                        src={img.signedUrl}
                        alt={img.name}
                        className="size-full object-cover"
                        loading="lazy"
                        onError={() => console.error("img falhou", { path: img.path, signedUrl: img.signedUrl })}
                      />
                    </div>

                    {/* Status badge (top-right) */}
                    <span className={`absolute right-1 top-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase shadow ${status.cls}`}>
                      {status.label}
                    </span>

                    {/* Actions (top-left) */}
                    <div className="absolute left-1 top-1 flex gap-1">
                      <a
                        href={img.signedUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-black/80"
                      >
                        Abrir
                      </a>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteImage(img.path);
                        }}
                        className="rounded-full bg-destructive/90 p-1 text-white hover:bg-destructive"
                        title="Excluir imagem"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>

                    {/* Info footer */}
                    <div className="absolute inset-x-0 bottom-0 space-y-0.5 bg-black/70 px-2 py-1.5 text-[10px] text-white">
                      <p className="truncate font-medium">{img.name}</p>
                      <div className="flex items-center justify-between gap-2 text-white/70">
                        <span className="truncate">{linkedProduct ? `→ ${linkedProduct.name}` : "—"}</span>
                        {dateStr && <span className="shrink-0">{dateStr}</span>}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, tone }: { label: string; value: number; tone?: "warning" | "success" }) {
  const toneClass =
    tone === "warning" ? "text-amber-600" : tone === "success" ? "text-green-600" : "text-foreground";
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${toneClass}`}>{value}</p>
    </div>
  );
}
