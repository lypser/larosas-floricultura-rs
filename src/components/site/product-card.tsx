import { Link } from "@tanstack/react-router";
import { formatBRL, getImageUrl, type Product } from "@/lib/catalog";
import { productImages } from "@/lib/images";
import { ImageIcon } from "lucide-react";

export function ProductCard({ product, eager = false }: { product: Product; eager?: boolean }) {
  return (
    <Link
      to="/produto/$slug"
      params={{ slug: product.slug }}
      className="group block"
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-secondary bloom-shadow transition-shadow group-hover:shadow-soft">
        {product.image ? (
          <img
            src={getImageUrl(product.image, product.updatedAt)}
            alt={product.name}
            loading={eager ? "eager" : "lazy"}
            className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            onLoad={(e) => {
              const img = e.currentTarget;
              console.log(`[Storefront Debug] Product: ${product.slug} | URL: ${img.src} | Status: Loaded`);
            }}
            onError={(e) => {
              const img = e.currentTarget;
              console.error(`[Storefront Debug] Product: ${product.slug} | URL: ${img.src} | Status: Error`);
            }}
          />
        ) : productImages[product.slug] ? (
          <img
            src={productImages[product.slug]}
            alt={product.name}
            loading={eager ? "eager" : "lazy"}
            className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground/30">
            <ImageIcon className="size-12" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
        <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-primary backdrop-blur-sm">
          {product.size === "P" ? "Pequeno" : product.size === "M" ? "Médio" : "Grande"}
        </span>
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <h3 className="font-serif text-xl leading-tight text-foreground">{product.name}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{product.shortDescription}</p>
        </div>
        <p className="shrink-0 font-serif text-xl text-primary">{formatBRL(product.price)}</p>
      </div>
    </Link>
  );
}
