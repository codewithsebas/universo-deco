"use client";

import type { Product } from "@/lib/types";
import { useCart } from "./CartProvider";
import { PlusIcon } from "./Icons";

export default function QuickAdd({ product }: { product: Pick<Product, "id" | "slug" | "name" | "image" | "price" | "stock" | "colors" | "sizes"> }) {
  const { add } = useCart();
  const color = product.colors[0]?.name;
  const size = product.sizes[0];
  const soldOut = product.stock <= 0;
  return (
    <button
      disabled={soldOut}
      onClick={() => add({ productId: product.id, slug: product.slug, qty: 1, color, size }, { name: product.name, image: product.image, price: product.price, color, size })}
      aria-label={soldOut ? "Agotado" : `Agregar ${product.name} al carrito`}
      className="press grid size-9 place-items-center rounded-full bg-ink text-white hover:bg-gold disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
    >
      <PlusIcon />
    </button>
  );
}
