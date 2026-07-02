import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { fetchProducts, type Product } from "./catalog";


type CartItem = { slug: string; qty: number };

type CartContextValue = {
  items: CartItem[];
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (slug: string, qty?: number) => void;
  remove: (slug: string) => void;
  setQty: (slug: string, qty: number) => void;
  clear: () => void;
  itemCount: number;
  detailed: { product: Product; qty: number; subtotal: number }[];
  total: number;
};

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "larosas:cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [open, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);


  useEffect(() => {
    async function init() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) setItems(JSON.parse(raw));
        
        const fetched = await fetchProducts();
        setDbProducts(fetched);
      } catch (err) {
        console.error("Cart hydration error:", err);
      }
      setHydrated(true);
    }
    init();
  }, []);

  // Cleanup invalid items once products are loaded
  useEffect(() => {
    if (dbProducts.length > 0 && items.length > 0) {
      const validItems = items.filter(i => dbProducts.some(p => p.slug === i.slug));
      if (validItems.length !== items.length) {
        setItems(validItems);
      }
    }
  }, [dbProducts, items]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const value = useMemo<CartContextValue>(() => {
    const detailed = items
      .map((i) => {
        const product = dbProducts.find((p) => p.slug === i.slug);
        if (!product) return null;
        return { product, qty: i.qty, subtotal: product.price * i.qty };
      })

    const validDetailed = detailed.filter(Boolean) as { product: Product; qty: number; subtotal: number }[];

    return {
      items,
      open,
      setOpen,
      itemCount: validDetailed.reduce((s, i) => s + i.qty, 0),
      detailed: validDetailed,
      total: validDetailed.reduce((s, d) => s + d.subtotal, 0),
      add: (slug, qty = 1) => {
        setItems((prev) => {
          const ex = prev.find((p) => p.slug === slug);
          if (ex) return prev.map((p) => (p.slug === slug ? { ...p, qty: p.qty + qty } : p));
          return [...prev, { slug, qty }];
        });
        setOpen(true);
      },
      remove: (slug) => setItems((prev) => prev.filter((p) => p.slug !== slug)),
      setQty: (slug, qty) =>
        setItems((prev) =>
          qty <= 0 ? prev.filter((p) => p.slug !== slug) : prev.map((p) => (p.slug === slug ? { ...p, qty } : p)),
        ),
      clear: () => setItems([]),
    };
  }, [items, open, dbProducts]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
