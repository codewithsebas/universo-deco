"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { formatCOP } from "@/lib/format";
import { useCart } from "./CartProvider";
import { CheckIcon, CloseIcon } from "./Icons";

export default function CartToast() {
  const { lastAdded, dismissToast, count } = useCart();

  useEffect(() => {
    if (!lastAdded) return;
    const t = setTimeout(dismissToast, 4500);
    return () => clearTimeout(t);
  }, [lastAdded, dismissToast]);

  if (!lastAdded) return null;

  return (
    <div
      key={lastAdded.key}
      role="status"
      aria-live="polite"
      className="animate-toast fixed inset-x-4 bottom-4 z-50 mx-auto max-w-sm rounded-2xl border border-line bg-paper p-4 shadow-[0_20px_50px_-20px_rgba(40,25,10,.45)] sm:left-auto sm:right-6 sm:mx-0"
    >
      <div className="flex items-center gap-2 text-sm font-medium text-gold-dark">
        <CheckIcon /> Agregado al carrito
        <button onClick={dismissToast} className="press ml-auto rounded-full p-1 text-muted hover:bg-sand hover:text-ink" aria-label="Cerrar">
          <CloseIcon className="size-4" />
        </button>
      </div>
      <div className="mt-3 flex gap-3">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-sand">
          {lastAdded.image && <Image src={lastAdded.image} alt="" fill sizes="64px" className="object-cover" />}
        </div>
        <div className="min-w-0 text-sm">
          <div className="truncate font-serif text-base">{lastAdded.name}</div>
          <div className="text-xs text-muted">{[lastAdded.color, lastAdded.size].filter(Boolean).join(" · ")}</div>
          <div className="mt-1 font-semibold">{formatCOP(lastAdded.price)}</div>
        </div>
      </div>
      <Link href="/carrito" onClick={dismissToast} className="press mt-4 block rounded-full bg-ink py-2.5 text-center text-sm font-medium text-white hover:bg-gold">
        Ver carrito ({count})
      </Link>
    </div>
  );
}
