import { X, Minus, Plus, Trash2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useCart } from "@/lib/cart";
import { formatBRL } from "@/lib/catalog";
import { productImages } from "@/lib/images";

export function CartDrawer() {
  const { open, setOpen, detailed, total, setQty, remove, itemCount } = useCart();

  return (
    <>
      <div
        aria-hidden={!open}
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm transition-opacity ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        aria-label="Carrinho"
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-background shadow-2xl transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <div>
            <p className="font-serif text-2xl text-foreground">Seu carrinho</p>
            <p className="text-xs text-muted-foreground">{itemCount} {itemCount === 1 ? "item" : "itens"}</p>
          </div>
          <button onClick={() => setOpen(false)} aria-label="Fechar" className="rounded-full p-2 hover:bg-secondary">
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {detailed.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <p className="font-serif text-2xl">Carrinho vazio</p>
              <p className="mt-2 text-sm text-muted-foreground">Adicione um buquê para começar.</p>
              <Link
                to="/produtos"
                onClick={() => setOpen(false)}
                className="mt-6 inline-flex items-center rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Ver catálogo
              </Link>
            </div>
          ) : (
            <ul className="space-y-5">
              {detailed.map(({ product, qty, subtotal }) => (
                <li key={product.slug} className="flex gap-4">
                  {product.image ? (
                    <img src={product.image} alt="" className="size-20 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <img src={productImages[product.slug]} alt="" className="size-20 shrink-0 rounded-lg object-cover" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-serif text-lg leading-tight">{product.name}</p>
                      <button onClick={() => remove(product.slug)} aria-label="Remover" className="p-1 text-muted-foreground hover:text-destructive">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <p className="text-sm text-muted-foreground">{formatBRL(product.price)} cada</p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-border">
                        <button onClick={() => setQty(product.slug, qty - 1)} className="p-2" aria-label="Diminuir"><Minus className="size-3.5" /></button>
                        <span className="w-8 text-center text-sm">{qty}</span>
                        <button onClick={() => setQty(product.slug, qty + 1)} className="p-2" aria-label="Aumentar"><Plus className="size-3.5" /></button>
                      </div>
                      <p className="font-medium">{formatBRL(subtotal)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {detailed.length > 0 && (
          <div className="border-t border-border bg-secondary/40 px-6 py-5">
            <div className="flex items-center justify-between">
              <p className="text-sm uppercase tracking-wider text-muted-foreground">Subtotal</p>
              <p className="font-serif text-2xl text-foreground">{formatBRL(total)}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Frete e prazo calculados no próximo passo.</p>
            <Link
              to="/checkout"
              onClick={() => setOpen(false)}
              className="mt-4 flex w-full items-center justify-center rounded-full bg-primary px-6 py-3.5 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Finalizar pedido
            </Link>
            
            <div className="mt-6 rounded-2xl bg-[#FDF8F5] p-5 text-center">
              <span className="mb-2 block text-xl">🌸</span>
              <p className="font-serif text-lg leading-snug text-foreground">
                Você está prestes a tornar um momento ainda mais especial.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Preencha os dados abaixo no próximo passo. Cuidarei pessoalmente de cada detalhe do seu pedido, com o carinho e a dedicação que fazem parte da história da La Rosa's.
              </p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
