import type { Metadata } from "next";
import CartView from "@/components/CartView";
import { getProducts } from "@/lib/catalog";

export const metadata: Metadata = { title: "Carrito" };

export default async function CarritoPage() {
  const [deco, lights] = await Promise.all([
    getProducts({ category: "decoracion", inStock: true, limit: 4 }),
    getProducts({ category: "iluminacion", inStock: true, limit: 4 }),
  ]);
  return <CartView suggestions={[...deco, ...lights]} />;
}
