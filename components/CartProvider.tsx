"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { readLocal, useLocal, writeLocal } from "@/lib/local-store";
import { quoteCart } from "@/lib/actions/store";
import type { CartLine, Quote } from "@/lib/types";
import type { DeliveryMethod } from "@/lib/database.types";

export type ToastPreview = { name: string; image: string | null; price: number; color?: string; size?: string };

type CartContextValue = {
  /** false durante el render del servidor: el carrito vive en este navegador. */
  ready: boolean;
  lines: CartLine[];
  count: number;
  add: (line: CartLine, preview: ToastPreview) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  keyOf: (l: Pick<CartLine, "productId" | "color" | "size">) => string;
  coupon: string | null;
  setCoupon: (code: string | null) => void;
  delivery: DeliveryMethod;
  setDelivery: (d: DeliveryMethod) => void;
  quote: Quote | null;
  quoting: boolean;
  quoteError: string | null;
  refreshQuote: () => void;
  lastAdded: (ToastPreview & { key: number }) | null;
  dismissToast: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "universo-deco-cart-v2";
const COUPON_KEY = "universo-deco-coupon";

const noopSubscribe = () => () => {};
const keyOf = (l: Pick<CartLine, "productId" | "color" | "size">) => [l.productId, l.color ?? "", l.size ?? ""].join("|");

function isLine(v: unknown): v is CartLine {
  return (
    typeof v === "object" && v !== null &&
    "productId" in v && typeof v.productId === "string" &&
    "slug" in v && typeof v.slug === "string" &&
    "qty" in v && typeof v.qty === "number"
  );
}

function parse(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter(isLine) : [];
  } catch {
    return [];
  }
}

function update(fn: (lines: CartLine[]) => CartLine[]) {
  const next = fn(parse(readLocal(STORAGE_KEY)));
  writeLocal(STORAGE_KEY, next.length ? JSON.stringify(next) : null);
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const raw = useLocal(STORAGE_KEY);
  const coupon = useLocal(COUPON_KEY);
  const lines = useMemo(() => parse(raw), [raw]);
  const [delivery, setDelivery] = useState<DeliveryMethod>("envio");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoting, startQuote] = useTransition();
  const [lastAdded, setLastAdded] = useState<(ToastPreview & { key: number }) | null>(null);
  const seq = useRef(0);
  const [tick, setTick] = useState(0);

  // Recotiza en el servidor cada vez que cambian las líneas, el cupón o la entrega.
  useEffect(() => {
    if (lines.length === 0) return;
    const id = ++seq.current;
    const t = setTimeout(() => {
      startQuote(async () => {
        const res = await quoteCart(lines, coupon, delivery);
        if (id !== seq.current) return;
        if (res.ok) {
          setQuote(res.data);
          setQuoteError(null);
        } else setQuoteError(res.error);
      });
    }, 150);
    return () => clearTimeout(t);
  }, [lines, coupon, delivery, tick]);

  const add = useCallback((line: CartLine, preview: ToastPreview) => {
    const k = keyOf(line);
    update((prev) =>
      prev.some((l) => keyOf(l) === k)
        ? prev.map((l) => (keyOf(l) === k ? { ...l, qty: Math.min(99, l.qty + line.qty) } : l))
        : [...prev, line],
    );
    setLastAdded({ ...preview, key: Date.now() });
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    update((prev) => prev.map((l) => (keyOf(l) === key ? { ...l, qty: Math.max(1, Math.min(99, qty)) } : l)));
  }, []);

  const remove = useCallback((key: string) => update((prev) => prev.filter((l) => keyOf(l) !== key)), []);
  const clear = useCallback(() => {
    writeLocal(STORAGE_KEY, null);
    writeLocal(COUPON_KEY, null);
  }, []);
  const setCoupon = useCallback((code: string | null) => writeLocal(COUPON_KEY, code ? code.trim().toUpperCase() : null), []);
  const dismissToast = useCallback(() => setLastAdded(null), []);
  const refreshQuote = useCallback(() => setTick((t) => t + 1), []);

  const value = useMemo<CartContextValue>(
    () => ({
      ready,
      lines,
      count: lines.reduce((a, l) => a + l.qty, 0),
      add,
      setQty,
      remove,
      clear,
      keyOf,
      coupon,
      setCoupon,
      delivery,
      setDelivery,
      quote: lines.length ? quote : null,
      quoting,
      quoteError,
      refreshQuote,
      lastAdded,
      dismissToast,
    }),
    [ready, lines, add, setQty, remove, clear, coupon, setCoupon, delivery, quote, quoting, quoteError, refreshQuote, lastAdded, dismissToast],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart debe usarse dentro de CartProvider");
  return ctx;
}
