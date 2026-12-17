"use client";

import Link from "next/link";
import { useState } from "react";
import type { Product } from "@/lib/types";
import ProductCard from "./ProductCard";
import { ArrowIcon } from "./Icons";

export default function BestSellers({ products }: { products: Product[] }) {
  const present = [...new Map(products.map((p) => [p.category.slug, p.category])).values()];
  const [cat, setCat] = useState<string>("todos");
  const list = cat === "todos" ? products : products.filter((p) => p.category.slug === cat);

  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <h2 className="font-serif text-[34px] leading-tight sm:text-5xl">
          Los más <span className="font-brand text-gold">vendidos</span>
        </h2>
        <Link href="/tienda" className="hidden items-center gap-1 text-sm text-ink/80 transition-colors hover:text-gold sm:inline-flex">
          Ver todos los productos <ArrowIcon />
        </Link>
      </div>
      <div className="no-scrollbar -mx-5 mt-6 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0" role="tablist">
        {[{ slug: "todos", name: "Todos" }, ...present].map((c) => (
          <button
            key={c.slug}
            role="tab"
            aria-selected={cat === c.slug}
            onClick={() => setCat(c.slug)}
            className={`press inline-flex h-10 shrink-0 items-center gap-1 rounded-full border px-4 text-sm ${
              cat === c.slug ? "border-ink bg-ink text-white" : "border-line bg-paper text-ink/75 hover:border-ink/40"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>
      <div key={cat} className="animate-fade-up mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {list.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </>
  );
}
