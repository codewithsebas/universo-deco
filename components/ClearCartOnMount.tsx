"use client";

import { useEffect } from "react";
import { useCart } from "./CartProvider";

/** Vacía el carrito cuando el pedido quedó registrado (y pagado, si fue por pasarela). */
export default function ClearCartOnMount() {
  const { clear, ready } = useCart();
  useEffect(() => {
    if (ready) clear();
  }, [ready, clear]);
  return null;
}
