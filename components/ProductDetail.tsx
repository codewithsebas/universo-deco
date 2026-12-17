"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { formatCOP } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useCart } from "./CartProvider";
import Barcode from "./Barcode";
import { PaymentLogoRow } from "./PaymentLogos";
import { ChatIcon, CheckIcon, MinusIcon, PlusIcon, ShieldIcon, StoreIcon, TruckIcon } from "./Icons";

export default function ProductDetail({ product, whatsapp, freeShippingFrom }: { product: Product; whatsapp: string; freeShippingFrom: number }) {
  const { add } = useCart();
  const [img, setImg] = useState(0);
  const [color, setColor] = useState(product.colors[0]?.name);
  const [size, setSize] = useState<string | undefined>(product.sizes[1] ?? product.sizes[0]);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<"desc" | "medidas" | "materiales" | "envio">("desc");
  const cat = product.category;
  const off = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  const soldOut = product.stock <= 0;
  const low = !soldOut && product.stock <= product.lowStockThreshold;
  const waText = `Hola Universo Deco, me interesa: ${product.name} (${[color, size].filter(Boolean).join(", ")}). Ref ${product.sku}`;
  const waLink = `https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(waText)}`;

  const tabs = [
    { id: "desc", label: "Descripción" },
    { id: "medidas", label: "Medidas" },
    { id: "materiales", label: "Materiales y cuidado" },
    { id: "envio", label: "Envío y retiro" },
  ] as const;

  return (
    <>
      <div className="mx-auto max-w-7xl px-5 pt-8 lg:px-8">
        <nav className="text-xs text-muted">
          <Link href="/" className="hover:text-gold">Inicio</Link> <span className="mx-1.5">/</span>
          <Link href={`/tienda/${cat.slug}`} className="hover:text-gold">{cat.name}</Link> <span className="mx-1.5">/</span>
          <span className="text-ink">{product.name}</span>
        </nav>

        <div className="mt-6 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          {/* Galería */}
          <div>
            <div className="relative aspect-[5/4] overflow-hidden rounded-3xl border border-line bg-sand">
              {product.gallery[img] && (
                <Image
                  key={img}
                  src={product.gallery[img]}
                  alt={product.name}
                  fill
                  loading="eager"
                  fetchPriority="high"
                  sizes="(min-width:1024px) 55vw, 100vw"
                  className="animate-fade-in object-cover"
                />
              )}
              {product.badge && (
                <span className="absolute left-4 top-4 rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white">
                  {product.badge === "Oferta" ? `-${off}%` : product.badge}
                </span>
              )}
            </div>
            {product.gallery.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-3">
                {product.gallery.map((g, i) => (
                  <button
                    key={g}
                    onClick={() => setImg(i)}
                    aria-pressed={i === img}
                    className={`press relative aspect-[4/3] overflow-hidden rounded-xl border-2 ${i === img ? "border-ink" : "border-transparent opacity-80 hover:opacity-100"}`}
                    aria-label={`Ver foto ${i + 1}`}
                  >
                    <Image src={g} alt="" fill sizes="20vw" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Compra */}
          <div className="lg:pt-2">
            <span className="rounded-full bg-gold-soft/50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-dark">
              {cat.name}
            </span>
            <h1 className="mt-4 font-serif text-4xl leading-tight sm:text-[44px]">{product.name}</h1>
            <p className="mt-2 text-muted">{product.short}</p>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-6">
              <span className="text-3xl font-semibold">{formatCOP(product.price)}</span>
              {product.oldPrice && (
                <>
                  <span className="text-muted line-through">{formatCOP(product.oldPrice)}</span>
                  <span className="rounded-full bg-[#c4532f]/10 px-2.5 py-1 text-xs font-semibold text-[#c4532f]">Ahorras {off}%</span>
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-muted">o hasta 12 cuotas con tarjeta de crédito</p>

            {product.colors.length > 0 && <div className="mt-6">
              <div className="text-sm">
                Color: <span className="font-medium">{color}</span>
              </div>
              <div className="mt-2 flex gap-2.5">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => setColor(c.name)}
                    aria-label={c.name}
                    title={c.name}
                    aria-pressed={color === c.name}
                    className={`press size-9 rounded-full border-2 p-0.5 hover:scale-110 ${color === c.name ? "border-ink" : "border-transparent"}`}
                  >
                    <span className="block size-full rounded-full border border-black/10" style={{ background: c.hex }} />
                  </button>
                ))}
              </div>
            </div>}

            {product.sizes.length > 0 && (
              <div className="mt-5">
                <div className="text-sm">Tamaño</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.sizes.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSize(s)}
                      aria-pressed={size === s}
                      className={`press rounded-full border px-4 py-2 text-sm ${size === s ? "border-ink bg-ink text-white" : "border-line bg-paper hover:border-ink/40"}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-7 flex gap-3">
              <div className="flex items-center rounded-full border border-line bg-paper">
                <button disabled={soldOut || qty <= 1} className="press grid size-12 place-items-center rounded-full disabled:opacity-30" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Menos">
                  <MinusIcon />
                </button>
                <span className="w-6 text-center text-sm font-medium">{qty}</span>
                <button disabled={soldOut || qty >= product.stock} className="press grid size-12 place-items-center rounded-full disabled:opacity-30" onClick={() => setQty((q) => Math.min(product.stock, q + 1))} aria-label="Más">
                  <PlusIcon />
                </button>
              </div>
              <button
                disabled={soldOut}
                onClick={() => add({ productId: product.id, slug: product.slug, qty, color, size }, { name: product.name, image: product.image, price: product.price, color, size })}
                className="press flex-1 rounded-full bg-ink px-6 text-sm font-medium text-white hover:bg-gold disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
              >
                {soldOut ? "Agotado" : "Agregar al carrito"}
              </button>
            </div>
            <a
              href={waLink}
              target="_blank"
              rel="noreferrer"
              className="press mt-3 flex items-center justify-center gap-2 rounded-full border border-ink/20 py-3 text-sm font-medium hover:border-ink hover:bg-paper"
            >
              <ChatIcon className="size-5" /> Comprar o asesorarme por WhatsApp
            </a>

            <div className={`mt-5 flex items-center gap-2 text-sm ${soldOut || low ? "text-danger" : "text-success"}`} aria-live="polite">
              <span className={`size-2 rounded-full ${soldOut || low ? "bg-danger" : "bg-success"}`} />
              {soldOut ? "Agotado por ahora. Escríbenos y te avisamos cuando llegue." : low ? `¡Quedan solo ${product.stock} ${product.stock === 1 ? "unidad" : "unidades"}!` : `Disponible · ${product.stock} unidades`}
            </div>

            <ul className="mt-6 space-y-2.5 border-t border-line pt-6 text-sm text-ink/80">
              <li className="flex gap-2.5"><TruckIcon className="size-5 text-gold" /> Envío a toda Colombia, gratis desde {formatCOP(freeShippingFrom)}</li>
              <li className="flex gap-2.5"><StoreIcon className="size-5 text-gold" /> Recógelo sin costo en nuestro local</li>
              <li className="flex gap-2.5"><CheckIcon className="size-5 text-gold" /> Garantía de 1 año en estructura</li>
              <li className="flex gap-2.5"><ShieldIcon className="size-5 text-gold" /> Pago seguro con tarjeta, PSE, Nequi o Daviplata</li>
            </ul>
            <PaymentLogoRow size="sm" className="mt-3" names={["visa", "mastercard", "pse", "nequi", "daviplata"]} />

            <div className="mt-6 flex items-center gap-4 rounded-2xl border border-line bg-paper p-4">
              {product.barcode && <Barcode value={product.barcode} height={40} className="h-14 w-auto shrink-0" />}
              <div className="text-xs text-muted">
                <div className="font-medium text-ink">Ref. {product.sku}</div>
                Cada pieza tiene su código: en el local la buscamos al instante.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pestañas */}
      <section className="mt-16 border-y border-line bg-sand/60">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="no-scrollbar flex gap-8 overflow-x-auto border-b border-line">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`-mb-px shrink-0 border-b-2 py-5 text-sm transition-colors ${tab === t.id ? "border-gold font-medium text-ink" : "border-transparent text-muted hover:text-ink"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div key={tab} className="animate-fade-in grid gap-10 py-10 lg:grid-cols-2">
            {tab === "desc" && (
              <>
                <p className="max-w-xl leading-relaxed text-ink/80">{product.description}</p>
                <dl className="divide-y divide-line">
                  {product.specs.map((s) => (
                    <div key={s.label} className="py-3">
                      <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-gold">{s.label}</dt>
                      <dd className="mt-0.5">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
            {tab === "medidas" && (
              <div>
                <div className="font-serif text-2xl">{product.dimensions}</div>
                <p className="mt-3 max-w-lg text-sm text-muted">
                  Antes de comprar, mide puertas, escaleras y ascensor. Si tienes dudas, escríbenos y te ayudamos a confirmar que entra.
                </p>
              </div>
            )}
            {tab === "materiales" && (
              <ul className="space-y-2 text-ink/80">
                {product.specs.map((s) => (
                  <li key={s.label}>
                    <span className="font-medium">{s.label}:</span> {s.value}
                  </li>
                ))}
                <li className="pt-2 text-sm text-muted">Limpia con paño seco o ligeramente húmedo. Evita la luz solar directa por largos periodos.</li>
              </ul>
            )}
            {tab === "envio" && (
              <div className="space-y-3 text-ink/80">
                <p><span className="font-medium">Envío a domicilio:</span> 3 a 8 días hábiles según la ciudad. Gratis desde {formatCOP(freeShippingFrom)}.</p>
                <p><span className="font-medium">Recoger en el local:</span> sin costo, listo en 24 horas.</p>
                <p><span className="font-medium">Cambios:</span> 30 días para cambios por defectos de fábrica.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
