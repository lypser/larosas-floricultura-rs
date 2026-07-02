import { useEffect, useState } from "react";
import { GripVertical, Plus, Pencil, Trash2, Save, X, Loader2, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type MenuItem = {
  id: string;
  nome: string;
  url: string;
  ordem: number;
  icone: string | null;
  ativo: boolean;
  nova_aba: boolean;
};

type FormState = {
  nome: string;
  url: string;
  icone: string;
  ativo: boolean;
  nova_aba: boolean;
};

const emptyForm: FormState = { nome: "", url: "", icone: "", ativo: true, nova_aba: false };

export function MenuManager() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editing, setEditing] = useState<MenuItem | "new" | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [isSaving, setIsSaving] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);

  const load = async () => {
    const { data, error } = await supabase
      .from("menu_items")
      .select("*")
      .order("ordem", { ascending: true });
    if (error) {
      alert("Erro ao carregar menu: " + error.message);
      return;
    }
    setItems((data ?? []) as MenuItem[]);
  };

  useEffect(() => {
    load().finally(() => setIsLoading(false));
  }, []);

  const openNew = () => {
    setEditing("new");
    setForm(emptyForm);
  };

  const openEdit = (item: MenuItem) => {
    setEditing(item);
    setForm({
      nome: item.nome,
      url: item.url,
      icone: item.icone ?? "",
      ativo: item.ativo,
      nova_aba: item.nova_aba,
    });
  };

  const close = () => {
    if (isSaving) return;
    setEditing(null);
  };

  const handleSave = async () => {
    if (!form.nome.trim() || !form.url.trim()) {
      alert("Nome e URL são obrigatórios.");
      return;
    }
    setIsSaving(true);
    try {
      const payload = {
        nome: form.nome.trim(),
        url: form.url.trim(),
        icone: form.icone.trim() || null,
        ativo: form.ativo,
        nova_aba: form.nova_aba,
      };
      if (editing === "new") {
        const nextOrdem = items.length ? Math.max(...items.map((i) => i.ordem)) + 1 : 1;
        const { error } = await supabase.from("menu_items").insert({ ...payload, ordem: nextOrdem });
        if (error) throw error;
      } else if (editing) {
        const { error } = await supabase.from("menu_items").update(payload).eq("id", editing.id);
        if (error) throw error;
      }
      await load();
      setEditing(null);
    } catch (err: any) {
      alert("Erro ao salvar: " + (err?.message ?? err));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (item: MenuItem) => {
    if (!confirm(`Excluir o item "${item.nome}"?`)) return;
    const { error } = await supabase.from("menu_items").delete().eq("id", item.id);
    if (error) {
      alert("Erro ao excluir: " + error.message);
      return;
    }
    await load();
  };

  const toggleActive = async (item: MenuItem) => {
    const { error } = await supabase
      .from("menu_items")
      .update({ ativo: !item.ativo })
      .eq("id", item.id);
    if (error) {
      alert("Erro: " + error.message);
      return;
    }
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, ativo: !i.ativo } : i)));
  };

  const persistOrder = async (ordered: MenuItem[]) => {
    const updates = ordered.map((item, idx) =>
      supabase.from("menu_items").update({ ordem: idx + 1 }).eq("id", item.id),
    );
    const results = await Promise.all(updates);
    const failed = results.find((r) => r.error);
    if (failed?.error) {
      alert("Erro ao reordenar: " + failed.error.message);
      await load();
    }
  };

  const handleDrop = async (targetId: string) => {
    if (!dragId || dragId === targetId) {
      setDragId(null);
      return;
    }
    const dragIndex = items.findIndex((i) => i.id === dragId);
    const targetIndex = items.findIndex((i) => i.id === targetId);
    if (dragIndex < 0 || targetIndex < 0) {
      setDragId(null);
      return;
    }
    const next = [...items];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(targetIndex, 0, moved);
    const renumbered = next.map((i, idx) => ({ ...i, ordem: idx + 1 }));
    setItems(renumbered);
    setDragId(null);
    await persistOrder(renumbered);
  };

  if (isLoading) return <Loader2 className="size-8 animate-spin text-primary mx-auto" />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-3xl">Menu do Site — Páginas Institucionais</h2>
          <p className="text-sm text-muted-foreground">Sobre, Contato e outras páginas fixas. As categorias aparecem automaticamente no menu quando marcadas com <strong>“Mostrar no Menu”</strong> em <em>Categorias</em>.</p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="size-4" /> Novo item
        </button>
      </div>

      <div className="grid gap-2">
        {items.map((item) => (
          <div
            key={item.id}
            draggable
            onDragStart={() => setDragId(item.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(item.id)}
            onDragEnd={() => setDragId(null)}
            className={`flex items-center gap-3 rounded-2xl border border-border bg-card p-3 ${dragId === item.id ? "opacity-60" : ""} ${!item.ativo ? "bg-muted/40" : ""}`}
          >
            <button
              type="button"
              className="cursor-grab text-muted-foreground hover:text-foreground"
              aria-label="Arrastar"
            >
              <GripVertical className="size-4" />
            </button>
            <span className="w-8 text-center text-xs font-semibold text-muted-foreground">{item.ordem}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium truncate">{item.nome}</span>
                {item.nova_aba && (
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] uppercase">nova aba</span>
                )}
                {!item.ativo && (
                  <span className="rounded-full bg-destructive/10 text-destructive px-2 py-0.5 text-[10px] uppercase">inativo</span>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate">{item.url}</p>
            </div>
            <button
              type="button"
              onClick={() => toggleActive(item)}
              className="flex size-9 items-center justify-center rounded-full border border-border hover:bg-secondary"
              aria-label={item.ativo ? "Desativar" : "Ativar"}
              title={item.ativo ? "Desativar" : "Ativar"}
            >
              {item.ativo ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
            </button>
            <button
              type="button"
              onClick={() => openEdit(item)}
              className="flex size-9 items-center justify-center rounded-full border border-border hover:bg-primary hover:text-primary-foreground"
              aria-label="Editar"
            >
              <Pencil className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => handleDelete(item)}
              className="flex size-9 items-center justify-center rounded-full border border-border hover:bg-destructive hover:text-destructive-foreground"
              aria-label="Excluir"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
        {items.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Nenhum item ainda. Clique em "Novo item" para começar.
          </p>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={close}>
          <div className="w-full max-w-lg rounded-2xl bg-card p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-serif text-2xl">{editing === "new" ? "Novo item" : "Editar item"}</h3>
              <button onClick={close} className="flex size-8 items-center justify-center rounded-full hover:bg-secondary" aria-label="Fechar">
                <X className="size-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">Nome</label>
                <input
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm"
                  placeholder="Ex: Buquês"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Link (URL ou rota interna)</label>
                <input
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm"
                  placeholder="/categoria/buques ou https://wa.me/..."
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Páginas internas começam com "/". Use URLs completas para WhatsApp, Instagram, PDFs etc.
                </p>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Ícone (opcional)</label>
                <input
                  value={form.icone}
                  onChange={(e) => setForm({ ...form, icone: e.target.value })}
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm"
                  placeholder="Nome do ícone (opcional)"
                />
              </div>
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.ativo}
                    onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
                  />
                  Ativo
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.nova_aba}
                    onChange={(e) => setForm({ ...form, nova_aba: e.target.checked })}
                  />
                  Abrir em nova aba
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={close}
                  disabled={isSaving}
                  className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-secondary"
                >
                  Cancelar
                </button>
                <button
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
        </div>
      )}
    </div>
  );
}
