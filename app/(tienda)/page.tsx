import Image from "next/image";
import Link from "next/link";
import { storePhoto } from "@/lib/images";
import { getCategories, getProducts, getStoreInfo } from "@/lib/catalog";
import ProductCard from "@/components/ProductCard";
import BestSellers from "@/components/BestSellers";
import HeroSlider, { type HeroSlide } from "@/components/HeroSlider";
import HeroHeadline from "@/components/HeroHeadline";
import { formatCOP } from "@/lib/format";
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
  const AMBIENT = ["juego-de-sala-capitone-blanco", "poltrona-capitone-azul-noche", "lampara-de-techo-anillos-led", "set-reloj-y-candelabros-dorados"];
  const ambient = AMBIENT.map((slug) => products.find((p) => p.slug === slug)).filter((p) => p !== undefined);
  const ambientCards = ambient.length >= 2 ? ambient : featured.slice(0, 4);
  const heroSlides: HeroSlide[] = [
    {
      image: storePhoto("f03"),
      alt: "Sala esquinera perla con cojines palo de rosa y mesa de cristal dorada",
      label: "En este ambiente",
      name: "Sala Esquinera Perla",
      href: "/producto/sala-esquinera-perla",
    },
    ...featured
      .filter((p) => p.image && p.slug !== "sala-esquinera-perla")
      .slice(0, 5)
      .map((p) => ({
        image: p.image!,
        alt: p.name,
        label: p.category.name,
        name: p.name,
        price: formatCOP(p.price),
        href: `/producto/${p.slug}`,
      })),
  ];

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative flex min-h-[calc(100svh-100px)] flex-col overflow-hidden bg-ink lg:min-h-[calc(100svh-116px)] lg:bg-sand">
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center gap-10 px-5 pb-16 pt-12 lg:grid lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-6 lg:px-8 lg:pb-0 lg:pt-0">
          <div className="animate-fade-up relative z-10 text-white [text-shadow:0_1px_14px_rgba(0,0,0,.5)] lg:py-10 lg:text-ink lg:[text-shadow:none]">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e2b877] lg:text-gold">Nueva colección 2026</span>
            <HeroHeadline />
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/tienda" className="inline-flex items-center gap-2 press rounded-full bg-white px-7 py-3.5 text-sm font-medium text-ink hover:bg-gold hover:text-white lg:bg-ink lg:text-white">
                Ver catálogo <ArrowIcon />
              </Link>
              <Link href="#visitanos" className="press rounded-full border border-white/40 px-7 py-3.5 text-sm font-medium hover:border-white hover:bg-white/10 lg:border-ink/25 lg:hover:border-ink lg:hover:bg-paper">
                Visita el local
              </Link>
            </div>
            <div className="mt-12 flex gap-10 text-sm">
              <div>
                <div className="font-serif text-3xl">{products.length}+</div>
                <div className="mt-1 text-[11px] uppercase tracking-[0.15em] text-white/85 lg:text-muted">Piezas en línea</div>
              </div>
              <div>
                <div className="font-serif text-3xl">{categories.length}</div>
                <div className="mt-1 text-[11px] uppercase tracking-[0.15em] text-white/85 lg:text-muted">Categorías</div>
              </div>
              <div>
                <div className="font-serif text-3xl">24/7</div>
                <div className="mt-1 text-[11px] uppercase tracking-[0.15em] text-white/85 lg:text-muted">Tienda abierta</div>
              </div>
            </div>
          </div>
          <div className="absolute inset-0 lg:relative lg:inset-auto lg:my-5 lg:self-stretch">
            <HeroSlider slides={heroSlides} />
          </div>
        </div>
      </section>

      {/* ---------- Beneficios ---------- */}
      <section className="border-b border-line bg-paper">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-4 gap-y-6 px-5 py-8 md:grid-cols-4 lg:px-8">
          {perks.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex flex-col items-start gap-2 min-[400px]:flex-row min-[400px]:gap-3">
              <Icon className="size-6 shrink-0 text-gold sm:size-7" />
              <div>
                <div className="text-sm font-semibold">{title}</div>
                <div className="text-xs text-muted">{text}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Categorías ---------- */}
      <section className="mx-auto max-w-7xl px-5 py-14 sm:py-20 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-serif text-[34px] leading-tight sm:text-5xl">
            Compra por <span className="font-brand text-gold">espacio</span>
          </h2>
          <Link href="/tienda" className="hidden items-center gap-1 text-sm text-ink/80 hover:text-gold sm:inline-flex">
            Ver todas las categorías <ArrowIcon />
          </Link>
        </div>
        <div className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 sm:mt-10 sm:gap-4 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
          {categories.slice(0, 4).map((c) => (
            <Link
              key={c.slug}
              href={`/tienda/${c.slug}`}
              className="group relative aspect-[3/4] w-[72%] shrink-0 snap-start overflow-hidden rounded-2xl sm:w-[44%] md:w-[31%] lg:w-auto"
            >
              {c.image && <Image src={c.image} alt={c.name} fill sizes="(min-width:1024px) 25vw, (min-width:768px) 31vw, 72vw" className="object-cover transition duration-700 group-hover:scale-105" />}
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
      <section className="bg-sand/70 py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <BestSellers products={featured} />
        </div>
      </section>

      {/* ---------- Compra el ambiente ---------- */}
      <section className="mx-auto max-w-7xl px-5 py-14 sm:py-20 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
            <Image src={storePhoto("f19")} alt="Juego de sala capitoné blanco con mesa de cristal dorada" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
            {[
              { top: "58%", left: "22%", label: "Juego de Sala Capitoné" },
              { top: "18%", left: "22%", label: "Espejo dorado" },
              { top: "72%", left: "50%", label: "Mesa de cristal" },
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
            <h2 className="mt-4 font-serif text-[34px] leading-tight sm:text-5xl">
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
      <section id="visitanos" className="scroll-mt-24 bg-paper py-14 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:px-8">
          {/* Móvil: fachada a lo ancho y debajo dos tarjetas; desde tablet, mosaico */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.2fr_1fr] sm:gap-4">
            <div className="relative col-span-2 aspect-[16/9] overflow-hidden rounded-3xl sm:col-span-1 sm:row-span-2 sm:aspect-auto sm:min-h-[420px]">
              <Image src={storePhoto("f01")} alt="Fachada de Universo Deco en Líbano, Tolima" fill sizes="(min-width:1024px) 35vw, (min-width:640px) 55vw, 100vw" className="object-cover" />
            </div>
            <div className="relative aspect-square overflow-hidden rounded-3xl sm:aspect-auto">
              <Image src={storePhoto("f06")} alt="Sala en exhibición con lámpara de anillos y poltronas azules" fill sizes="(min-width:1024px) 25vw, 45vw" className="object-cover" />
            </div>
            <div className="flex flex-col justify-center rounded-3xl bg-ink p-4 text-white sm:p-5">
              <BarcodeIcon className="size-7 text-gold-soft sm:size-8" />
              <div className="mt-3 font-serif text-lg leading-tight sm:text-xl">Un solo inventario</div>
              <div className="mt-1 text-xs text-white/70">Local y web conectados por código de barras</div>
            </div>
          </div>
          <div className="flex flex-col justify-center">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">Nuestro local</span>
            <h2 className="mt-4 font-serif text-[34px] leading-tight sm:text-5xl">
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
      <section className="bg-ink py-14 text-white sm:py-20">
        <div className="mx-auto max-w-3xl px-5 text-center">
          <h2 className="font-serif text-[34px] leading-tight sm:text-5xl">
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
