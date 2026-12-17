import Image from "next/image";
import Link from "next/link";
import { photo } from "@/lib/images";
import { getCategories, getProducts, getStoreInfo } from "@/lib/catalog";
import ProductCard from "@/components/ProductCard";
import BestSellers from "@/components/BestSellers";
import { ArrowIcon, BarcodeIcon, ChatIcon, CheckIcon, ShieldIcon, StoreIcon, TruckIcon } from "@/components/Icons";

const perks = [
  { icon: TruckIcon, title: "Envíos a toda Colombia", text: "Entrega e instalación en tu ciudad" },
  { icon: StoreIcon, title: "Recoge en el local", text: "Compra en línea y recoge sin costo" },
  { icon: ShieldIcon, title: "Pago 100% seguro", text: "PSE, Nequi y tarjetas" },
  { icon: ChatIcon, title: "Asesoría personalizada", text: "Te ayudamos a elegir por WhatsApp" },
];

export default async function Home() {
  const [products, categories, store] = await Promise.all([getProducts(), getCategories(), getStoreInfo()]);
  const featured = products.filter((p) => p.featured);
  const AMBIENT = ["sofa-arena-3-puestos", "poltrona-mostaza", "lamparas-colgantes-cobre", "jarron-ceramica-marfil"];
  const ambient = AMBIENT.map((slug) => products.find((p) => p.slug === slug)).filter((p) => p !== undefined);
  const ambientCards = ambient.length >= 2 ? ambient : featured.slice(0, 4);

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden bg-sand">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-0 pt-12 lg:grid-cols-[1fr_1.05fr] lg:gap-6 lg:px-8 lg:pt-0">
          <div className="animate-fade-up lg:py-24">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">Nueva colección 2026</span>
            <h1 className="mt-5 font-serif text-[44px] leading-[1.02] tracking-tight sm:text-6xl lg:text-[76px]">
              Muebles que
              <br />
              <span className="font-brand text-gold">se sienten</span>
              <br />
              hogar
            </h1>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-muted">
              Salas, comedores, alcobas y decoración elegidos pieza por pieza. Míralos en nuestro local o cómpralos desde
              aquí, con envío a tu casa.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/tienda" className="inline-flex items-center gap-2 press rounded-full bg-ink px-7 py-3.5 text-sm font-medium text-white hover:bg-gold">
                Ver catálogo <ArrowIcon />
              </Link>
              <Link href="#visitanos" className="press rounded-full border border-ink/25 px-7 py-3.5 text-sm font-medium hover:border-ink hover:bg-paper">
                Visita el local
              </Link>
            </div>
            <div className="mt-12 flex gap-10 text-sm">
              <div>
                <div className="font-serif text-3xl">{products.length}+</div>
                <div className="mt-1 text-[11px] uppercase tracking-[0.15em] text-muted">Piezas en línea</div>
              </div>
              <div>
                <div className="font-serif text-3xl">{categories.length}</div>
                <div className="mt-1 text-[11px] uppercase tracking-[0.15em] text-muted">Categorías</div>
              </div>
              <div>
                <div className="font-serif text-3xl">24/7</div>
                <div className="mt-1 text-[11px] uppercase tracking-[0.15em] text-muted">Tienda abierta</div>
              </div>
            </div>
          </div>
          <div className="relative -mx-5 h-[380px] sm:h-[480px] lg:mx-0 lg:h-[640px]">
            <Image
              src={photo("1583847268964-b28dc8f51f92", 1600)}
              alt="Sala con sofá claro, mesas de madera y plantas"
              fill
              loading="eager"
              fetchPriority="high"
              sizes="(min-width:1024px) 55vw, 100vw"
              className="object-cover lg:rounded-bl-[48px]"
            />
            <div className="absolute bottom-6 left-6 hidden max-w-[240px] rounded-2xl bg-paper/95 p-4 shadow-lg backdrop-blur sm:block">
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">En este ambiente</div>
              <div className="mt-1 font-serif text-lg leading-tight">Sofá Arena 3 puestos</div>
              <Link href="/producto/sofa-arena-3-puestos" className="mt-2 inline-flex items-center gap-1 text-sm text-ink/80 hover:text-gold">
                Ver producto <ArrowIcon className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Beneficios ---------- */}
      <section className="border-b border-line bg-paper">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-6 px-5 py-8 lg:grid-cols-4 lg:px-8">
          {perks.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-3 pr-4">
              <Icon className="size-7 shrink-0 text-gold" />
              <div>
                <div className="text-sm font-semibold">{title}</div>
                <div className="text-xs text-muted">{text}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Categorías ---------- */}
      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-serif text-4xl sm:text-5xl">
            Compra por <span className="font-brand text-gold">espacio</span>
          </h2>
          <Link href="/tienda" className="hidden items-center gap-1 text-sm text-ink/80 hover:text-gold sm:inline-flex">
            Ver todas las categorías <ArrowIcon />
          </Link>
        </div>
        <div className="no-scrollbar -mx-5 mt-10 flex snap-x gap-4 overflow-x-auto px-5 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
          {categories.slice(0, 4).map((c) => (
            <Link
              key={c.slug}
              href={`/tienda/${c.slug}`}
              className="group relative aspect-[3/4] w-[70%] shrink-0 snap-start overflow-hidden rounded-2xl sm:w-[44%] lg:w-auto"
            >
              {c.image && <Image src={c.image} alt={c.name} fill sizes="(min-width:1024px) 25vw, 70vw" className="object-cover transition duration-700 group-hover:scale-105" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
              <span className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-white/85 text-ink transition group-hover:bg-gold group-hover:text-white">
                <ArrowIcon />
              </span>
              <div className="absolute bottom-5 left-5 text-white">
                <div className="font-serif text-2xl">{c.name}</div>
                <div className="text-xs text-white/80">{c.description}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------- Más vendidos ---------- */}
      <section className="bg-sand/70 py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <BestSellers products={featured} />
        </div>
      </section>

      {/* ---------- Compra el ambiente ---------- */}
      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
            <Image src={photo("1600210492486-724fe5c67fb0", 1400)} alt="Ambiente de sala completo" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
            {[
              { top: "58%", left: "52%", label: "Sofá Arena" },
              { top: "30%", left: "28%", label: "Cuadros" },
              { top: "70%", left: "20%", label: "Mesa auxiliar" },
            ].map((d) => (
              <span key={d.label} style={{ top: d.top, left: d.left }} className="group absolute">
                <span className="relative grid size-6 place-items-center rounded-full bg-white/90 shadow">
                  <span className="size-2.5 rounded-full bg-gold" />
                  <span className="absolute inset-0 animate-ping rounded-full bg-white/60" />
                </span>
                <span className="absolute left-8 top-0 whitespace-nowrap rounded-full bg-paper px-3 py-1 text-xs font-medium opacity-0 shadow transition group-hover:opacity-100">
                  {d.label}
                </span>
              </span>
            ))}
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">Compra el ambiente</span>
            <h2 className="mt-4 font-serif text-4xl leading-tight sm:text-5xl">
              Lleva el espacio <span className="font-brand text-gold">completo</span>
            </h2>
            <p className="mt-4 max-w-md text-muted">
              Cada ambiente que armamos en el local tiene sus productos enlazados. Agrega las piezas que te gustan en un clic.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-4">
              {ambientCards.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Visítanos / código de barras ---------- */}
      <section id="visitanos" className="scroll-mt-24 bg-paper py-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 lg:grid-cols-[1.1fr_1fr] lg:px-8">
          <div className="grid grid-cols-[1.2fr_1fr] gap-4">
            <div className="relative row-span-2 min-h-[420px] overflow-hidden rounded-3xl">
              <Image src={photo("1618220252344-8ec99ec624b1", 1000)} alt="Recibidor con espejo redondo y banca de madera" fill sizes="35vw" className="object-cover" />
            </div>
            <div className="relative overflow-hidden rounded-3xl">
              <Image src={photo("1540932239986-30128078f3c5", 700)} alt="Lámparas en cobre" fill sizes="25vw" className="object-cover" />
            </div>
            <div className="flex flex-col justify-center rounded-3xl bg-ink p-5 text-white">
              <BarcodeIcon className="size-8 text-gold-soft" />
              <div className="mt-3 font-serif text-xl leading-tight">Un solo inventario</div>
              <div className="mt-1 text-xs text-white/70">Local y web conectados por código de barras</div>
            </div>
          </div>
          <div className="flex flex-col justify-center">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">Nuestro local</span>
            <h2 className="mt-4 font-serif text-4xl leading-tight sm:text-5xl">
              Ven a sentarte en <span className="font-brand text-gold">el sofá</span> antes de llevarlo
            </h2>
            <p className="mt-5 max-w-lg text-muted">
              Todo lo que ves en la web está también en nuestro local. Compra en línea y recógelo, o visítanos para ver
              texturas, colores y medidas en persona.
            </p>
            <ul className="mt-7 space-y-4">
              {[
                ["Asesoría en el local o por WhatsApp", "Te ayudamos a escoger medidas, colores y combinaciones."],
                ["Disponibilidad real", "Cada pieza tiene su código: lo que ves disponible, existe."],
                ["Recoge sin costo", "Compra en línea y pasa por tu pedido cuando quieras."],
              ].map(([t, d]) => (
                <li key={t} className="flex gap-3">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-gold-soft/60 text-gold-dark">
                    <CheckIcon className="size-3.5" />
                  </span>
                  <div>
                    <div className="text-sm font-semibold">{t}</div>
                    <div className="text-sm text-muted">{d}</div>
                  </div>
                </li>
              ))}
            </ul>
            {(store.address || store.hours) && (
              <div className="mt-8 rounded-2xl border border-line bg-cream p-5 text-sm">
                {store.address && <div className="font-semibold">{[store.address, store.city].filter(Boolean).join(", ")}</div>}
                {store.hours && <div className="text-muted">{store.hours}</div>}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="bg-ink py-20 text-white">
        <div className="mx-auto max-w-3xl px-5 text-center">
          <h2 className="font-serif text-4xl sm:text-5xl">
            ¿No sabes qué <span className="font-brand text-gold-soft">elegir</span>?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-white/70">
            Envíanos una foto de tu espacio y te recomendamos piezas que encajen en medidas y estilo.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href={`https://wa.me/${store.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent("Hola Universo Deco")}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3.5 text-sm font-medium text-white hover:bg-gold-dark">
              <ChatIcon className="size-5" /> Escríbenos por WhatsApp
            </a>
            <Link href="/tienda" className="rounded-full border border-white/30 px-7 py-3.5 text-sm font-medium hover:border-white">
              Explorar la tienda
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
