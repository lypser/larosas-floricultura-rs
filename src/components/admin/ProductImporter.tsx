import React, { useState, useCallback } from 'react';
import { Upload, FileSpreadsheet, AlertCircle, Check, Loader2, X, Eye, ArrowRight, Settings2, Info } from 'lucide-react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { supabase } from '@/integrations/supabase/client';
import { type Product, type Category } from '@/lib/catalog';
import { cn } from '@/lib/utils';

interface ImportPreviewProduct extends Partial<Product> {
  id?: string;
  error?: string;
  status?: 'pending' | 'success' | 'error';
  rawRow?: any;
}

type ColumnMapping = {
  name: string;
  price: string;
  description: string;
  category: string;
  image: string;
};

export function ProductImporter({ categories, onComplete }: { categories: Category[], onComplete: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [rawData, setRawData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({
    name: '',
    price: '',
    description: '',
    category: '',
    image: ''
  });
  const [products, setProducts] = useState<ImportPreviewProduct[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [showMapping, setShowMapping] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const headerHints = {
    name: ['name', 'nome', 'produto', 'titulo', 'product_name', 'title'],
    price: ['price', 'valor', 'preco', 'price_brl', 'sale_price', 'value'],
    description: ['description', 'descricao', 'detalhes', 'content', 'resumo', 'body'],
    category: ['category', 'categoria', 'tipo', 'collection', 'tags'],
    image: ['image', 'imagem', 'foto', 'img', 'src', 'url']
  };

  const autoDetectMapping = (fileHeaders: string[]) => {
    const newMapping: ColumnMapping = { name: '', price: '', description: '', category: '', image: '' };
    
    Object.keys(headerHints).forEach((key) => {
      const field = key as keyof ColumnMapping;
      const match = fileHeaders.find(h => 
        headerHints[field].some(hint => h.toLowerCase().trim().includes(hint))
      );
      if (match) newMapping[field] = match;
    });

    return newMapping;
  };

  const handleFile = (uploadedFile: File) => {
    setFile(uploadedFile);
    setIsProcessing(true);
    const reader = new FileReader();

    reader.onload = (event) => {
      const bstr = event.target?.result;
      const extension = uploadedFile.name.split('.').pop()?.toLowerCase();

      if (extension === 'csv') {
        Papa.parse(uploadedFile, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => {
            const detectedHeaders = Object.keys(results.data[0] || {});
            setRawData(results.data);
            setHeaders(detectedHeaders);
            setMapping(autoDetectMapping(detectedHeaders));
            setIsProcessing(false);
            setShowMapping(true);
          }
        });
      } else {
        const workbook = XLSX.read(bstr, { type: 'binary' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(sheet);
        const detectedHeaders = Object.keys(data[0] || {});
        setRawData(data);
        setHeaders(detectedHeaders);
        setMapping(autoDetectMapping(detectedHeaders));
        setIsProcessing(false);
        setShowMapping(true);
      }
    };

    if (uploadedFile.name.endsWith('.csv')) reader.readAsText(uploadedFile);
    else reader.readAsBinaryString(uploadedFile);
  };

  const applyMapping = () => {
    const mapped: ImportPreviewProduct[] = rawData.map((row) => {
      const priceStr = String(row[mapping.price] || '0');
      const cleanPrice = parseFloat(priceStr.replace(/[^\d.,]/g, '').replace(',', '.'));
      const name = String(row[mapping.name] || '').trim();
      
      return {
        id: Math.random().toString(36).substr(2, 9),
        name,
        price: isNaN(cleanPrice) ? 0 : cleanPrice,
        category: String(row[mapping.category] || '').toLowerCase().trim() || categories[0]?.slug || '',
        shortDescription: String(row[mapping.description] || '').trim(),
        image: String(row[mapping.image] || '').trim(),
        size: 'M' as const,
        slug: name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
        status: 'pending' as const,
        rawRow: row
      };
    }).filter(p => p.name);

    setProducts(mapped);
    setShowMapping(false);
    setShowPreview(true);
  };

  const handleImport = async () => {
    setIsImporting(true);
    setProgress(0);
    const total = products.length;
    const currentProducts = [...products];

    for (let i = 0; i < total; i++) {
      const p = currentProducts[i];
      if (p.status === 'success') continue;

      try {
        const { error } = await supabase.from("products").upsert([{
          name: p.name || "Sem nome",
          price: p.price || 0,
          category_slug: p.category || categories[0]?.slug || "",
          short_description: p.shortDescription || "",
          image: p.image || "",
          size: p.size || "M",
          slug: p.slug || `prod-${Date.now()}-${i}`,
          updated_at: new Date().toISOString()
        }], { onConflict: 'slug' });

        if (error) throw error;
        currentProducts[i] = { ...p, status: 'success' };
      } catch (err: any) {
        currentProducts[i] = { ...p, status: 'error', error: err.message };
      }
      setProducts([...currentProducts]);
      setProgress(Math.round(((i + 1) / total) * 100));
    }

    setIsImporting(false);
  };

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile && (droppedFile.name.endsWith('.csv') || droppedFile.name.endsWith('.xlsx') || droppedFile.name.endsWith('.xls'))) {
      handleFile(droppedFile);
    }
  }, []);

  return (
    <div className="space-y-6">
      {!file ? (
        <div 
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={cn(
            "group relative overflow-hidden rounded-3xl border-2 border-dashed p-12 text-center transition-all duration-300",
            isDragging ? "border-primary bg-primary/5 scale-[0.99]" : "border-border bg-card hover:border-primary/50"
          )}
        >
          <div className="relative z-10 space-y-4">
            <div className="mx-auto flex size-20 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-inner">
              <Upload className="size-10" />
            </div>
            <div>
              <h3 className="text-2xl font-serif">Importação Inteligente</h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
                Arraste seu catálogo do WhatsApp ou Excel. Detectamos as colunas automaticamente.
              </p>
            </div>
            <div className="flex flex-col items-center gap-4 pt-2">
              <label className="relative inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary px-10 py-4 text-sm font-semibold text-primary-foreground shadow-lg transition-all hover:scale-105 hover:shadow-primary/20 active:scale-95">
                <input type="file" accept=".csv, .xlsx, .xls" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} className="hidden" />
                Selecionar Planilha
              </label>
            </div>
            <div className="flex items-center justify-center gap-6 pt-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              <span className="flex items-center gap-1"><Check className="size-3" /> WhatsApp Business</span>
              <span className="flex items-center gap-1"><Check className="size-3" /> Excel / CSV</span>
              <span className="flex items-center gap-1"><Check className="size-3" /> Auto-Mapping</span>
            </div>
          </div>
        </div>
      ) : showMapping ? (
        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6 rounded-3xl border border-border bg-card p-8 shadow-soft">
          <div className="flex items-center justify-between border-b border-border pb-6">
            <div>
              <h4 className="font-serif text-2xl">Mapeamento de Colunas</h4>
              <p className="text-sm text-muted-foreground">Confirme se as colunas da sua planilha estão corretas.</p>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-secondary/50 px-4 py-2 text-xs font-medium">
              <FileSpreadsheet className="size-4 text-primary" /> {file.name}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {(Object.keys(mapping) as Array<keyof ColumnMapping>).map((field) => (
              <div key={field} className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {field === 'name' ? 'Nome do Produto' : 
                   field === 'price' ? 'Preço' : 
                   field === 'description' ? 'Descrição' : 
                   field === 'category' ? 'Categoria' : 'Imagem'}
                </label>
                <select 
                  value={mapping[field]}
                  onChange={(e) => setMapping({ ...mapping, [field]: e.target.value })}
                  className="w-full rounded-xl border border-border bg-secondary/30 px-4 py-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option value="">Ignorar este campo</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-6">
            <button onClick={() => setFile(null)} className="text-sm font-medium text-muted-foreground hover:text-foreground">
              Cancelar e Voltar
            </button>
            <button 
              onClick={applyMapping}
              className="flex items-center gap-2 rounded-full bg-primary px-8 py-3 text-sm font-semibold text-primary-foreground shadow-lg transition-all hover:scale-105"
            >
              Continuar para Preview <ArrowRight className="size-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent">
                <Eye className="size-6" />
              </div>
              <div>
                <h4 className="font-serif text-2xl">Visualizar Importação</h4>
                <p className="text-sm text-muted-foreground">{products.length} produtos prontos para importar.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowMapping(true)}
                className="flex items-center gap-2 rounded-full border border-border bg-card px-6 py-2.5 text-sm font-medium hover:bg-secondary"
              >
                <Settings2 className="size-4" /> Ajustar Mapeamento
              </button>
              <button 
                disabled={isImporting}
                onClick={handleImport}
                className="flex items-center gap-2 rounded-full bg-accent px-8 py-2.5 text-sm font-semibold text-accent-foreground shadow-lg transition-all hover:scale-105 disabled:opacity-50"
              >
                {isImporting ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                {isImporting ? `Importando (${progress}%)` : "Iniciar Importação"}
              </button>
            </div>
          </div>

          {isImporting && (
            <div className="overflow-hidden rounded-full bg-secondary h-2 shadow-inner">
              <div 
                className="h-full bg-accent transition-all duration-500 ease-out" 
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
            <div className="max-h-[500px] overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 bg-secondary/80 font-medium backdrop-blur-md">
                  <tr>
                    <th className="px-6 py-4">Produto</th>
                    <th className="px-6 py-4">Categoria</th>
                    <th className="px-6 py-4">Preço</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {products.map((p, idx) => (
                    <tr key={p.id} className="group hover:bg-secondary/20">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {p.image && <img src={p.image} className="size-10 rounded-lg object-cover bg-secondary" alt="" onError={(e) => (e.currentTarget.style.display = 'none')} />}
                          <div>
                            <div className="font-medium text-foreground">{p.name}</div>
                            <div className="max-w-[300px] truncate text-xs text-muted-foreground">{p.shortDescription}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <select 
                          value={p.category}
                          onChange={(e) => {
                            const newProducts = [...products];
                            newProducts[idx] = { ...newProducts[idx], category: e.target.value };
                            setProducts(newProducts);
                          }}
                          className="rounded-lg border border-border bg-transparent px-3 py-1.5 text-xs focus:ring-1 focus:ring-primary"
                        >
                          {categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                        </select>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-muted-foreground">R$</span>
                          <input 
                            type="number"
                            value={p.price}
                            onChange={(e) => {
                              const newProducts = [...products];
                              newProducts[idx] = { ...newProducts[idx], price: parseFloat(e.target.value) };
                              setProducts(newProducts);
                            }}
                            className="w-20 rounded-lg border border-border bg-transparent px-2 py-1.5 text-xs font-medium focus:ring-1 focus:ring-primary"
                          />
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {p.status === 'success' ? (
                          <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-green-600">
                            <Check className="size-3" /> Sucesso
                          </span>
                        ) : p.status === 'error' ? (
                          <div className="group relative flex items-center gap-1 text-[10px] font-bold uppercase text-destructive">
                            <AlertCircle className="size-3" /> Erro
                            <div className="absolute bottom-full left-0 mb-2 hidden w-48 rounded-xl bg-destructive p-3 text-[10px] normal-case text-white shadow-xl group-hover:block z-20">
                              {p.error}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[10px] font-bold uppercase text-muted-foreground/60">Pendente</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => setProducts(products.filter(item => item.id !== p.id))}
                          className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                        >
                          <X className="size-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {products.length === 0 && (
              <div className="flex flex-col items-center justify-center p-20 text-center">
                <Info className="mb-4 size-10 text-muted-foreground/30" />
                <p className="text-muted-foreground">Nenhum produto para exibir.</p>
              </div>
            )}
            <div className="flex items-center justify-between border-t border-border bg-secondary/20 px-6 py-4">
              <div className="text-xs text-muted-foreground">
                Total de <span className="font-bold text-foreground">{products.length}</span> produtos mapeados.
              </div>
              {isImporting && (
                <div className="text-xs font-medium text-accent animate-pulse">
                  Importando produtos para o banco de dados...
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
