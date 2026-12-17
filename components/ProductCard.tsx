import Image from "next/image";
import Link from "next/link";
import { formatCOP } from "@/lib/format";
import type { Badge, Product } from "@/lib/types";
import QuickAdd from "./QuickAdd";

const badgeStyle: Record<Badge, string> = {
  Nuevo: "bg-ink text-white",
  "Más vendido": "bg-gold text-white",
  Oferta: "bg-danger text-white",
};

export default function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const off = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  const soldOut = product.stock <= 0;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-paper transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-24px_rgba(60,40,20,.35)] focus-within:-translate-y-1 focus-within:shadow-[0_18px_40px_-24px_rgba(60,40,20,.35)]">
      <Link href={`/producto/${product.slug}`} className="relative block aspect-[4/3.4] overflow-hidden bg-sand">
        {product.image && (
          <Image
            src={product.image}
            alt={product.name}
            fill
            loading={priority ? "eager" : undefined}
            sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw"
            className={`object-cover transition duration-700 ease-out group-hover:scale-[1.05] ${soldOut ? "opacity-60 grayscale-[35%]" : ""}`}
          />
        )}
        {soldOut ? (
          <span className="absolute left-2 top-2 rounded-full bg-paper/95 px-2.5 py-1 text-[11px] font-semibold text-ink sm:left-3 sm:top-3">Agotado</span>
        ) : (
          product.badge && (
            <span className={`absolute left-2 top-2 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:left-3 sm:top-3 ${badgeStyle[product.badge]}`}>
              {product.badge === "Oferta" && off > 0 ? `-${off}%` : product.badge}
            </span>
          )
        )}
      </Link>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <span className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-gold sm:text-[11px] sm:tracking-[0.16em]">{product.category.name}</span>
        <Link href={`/producto/${product.slug}`} className="mt-1 line-clamp-2 min-h-[2lh] font-serif text-[15px] leading-snug transition-colors hover:text-gold sm:text-[17px]">
          {product.name}
        </Link>
        <p className="mt-1 line-clamp-1 min-h-[1lh] text-xs text-muted max-[399px]:hidden">{product.short}</p>
        <div className="mt-auto flex flex-col gap-2.5 pt-3 sm:flex-row sm:items-end sm:justify-between sm:gap-2 sm:pt-4">
          <div className="min-w-0">
            <div className="text-[14px] font-semibold tabular-nums leading-tight sm:text-base">{formatCOP(product.price)}</div>
            {/* Siempre ocupa su línea (aunque no haya precio anterior) para que todas las tarjetas midan igual */}
            <div className={`text-[11px] tabular-nums text-muted line-through sm:text-xs ${product.oldPrice ? "" : "invisible"}`} aria-hidden={!product.oldPrice}>
              {product.oldPrice ? formatCOP(product.oldPrice) : "\u00a0"}
            </div>
          </div>
          <QuickAdd product={product} />
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-paper">
      <div className="aspect-[4/3.4] animate-pulse bg-sand" />
      <div className="space-y-2 p-4">
        <div className="h-3 w-16 animate-pulse rounded bg-sand" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-sand" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-sand" />
        <div className="flex justify-between pt-3">
          <div className="h-4 w-20 animate-pulse rounded bg-sand" />
          <div className="hidden size-9 animate-pulse rounded-full bg-sand sm:block" />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4" aria-busy="true" aria-label="Cargando productos">
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
