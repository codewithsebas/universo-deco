import Link from "next/link";
import { Suspense } from "react";
import { getCategories, getProducts, type CatalogFilters } from "@/lib/catalog";
import { SORTS, type Category, type SortKey } from "@/lib/types";
import ProductCard, { ProductGridSkeleton } from "./ProductCard";
import CatalogBrowser from "./CatalogBrowser";
import { SearchIcon } from "./Icons";

type SP = Promise<Record<string, string | string[] | undefined>>;

function parseFilters(sp: Record<string, string | string[] | undefined>, category?: string): CatalogFilters {
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const orden = one("orden");
  const [min, max] = (one("precio") ?? "").split("-").map((n) => (n ? Number(n) : undefined));
  return {
    category,
    q: one("q")?.slice(0, 80),
    sort: orden && orden in SORTS ? (orden as SortKey) : "relevancia",
    min: Number.isFinite(min) ? min : undefined,
    max: Number.isFinite(max) ? max : undefined,
    inStock: one("disponibles") === "1",
  };
}

async function Results({ searchParams, category }: { searchParams: SP; category?: string }) {
  const filters = parseFilters(await searchParams, category);
  const list = await getProducts(filters);
  return (
    <CatalogBrowser total={list.length}>
      {list.length === 0 ? (
        <div className="animate-fade-in grid place-items-center rounded-3xl border border-dashed border-line bg-paper px-6 py-20 text-center">
          <SearchIcon className="size-10 text-gold" />
          <h2 className="mt-4 font-serif text-2xl">No encontramos productos</h2>
          <p className="mt-2 max-w-sm text-sm text-muted">
            {filters.q ? `No hay resultados para “${filters.q}”. ` : ""}Prueba con otras palabras o quita algunos filtros.
          </p>
          <Link href={category ? `/tienda/${category}` : "/tienda"} className="press mt-6 rounded-full bg-ink px-6 py-3 text-sm font-medium text-white hover:bg-gold">
            Ver todos los productos
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {list.map((p, i) => (
            <div key={p.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
              <ProductCard product={p} priority={i < 4} />
            </div>
          ))}
        </div>
      )}
    </CatalogBrowser>
  );
}

export default async function Catalog({ active, searchParams }: { active?: Category; searchParams: SP }) {
  const categories = await getCategories();

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:py-12 lg:px-8 lg:py-16">
      <nav className="text-xs text-muted" aria-label="Ruta">
        <Link href="/" className="inline-block py-2 hover:text-gold">Inicio</Link> <span className="mx-1.5">/</span>
        <Link href="/tienda" className="inline-block py-2 hover:text-gold">Tienda</Link>
        {active && (
          <>
            <span className="mx-1.5">/</span> <span className="text-ink">{active.name}</span>
          </>
        )}
      </nav>
      <div className="mt-2 sm:mt-4">
        <h1 className="font-serif text-[34px] leading-tight sm:text-5xl">{active ? active.name : "Toda la tienda"}</h1>
        <p className="mt-2 text-muted">{active ? active.description : "Muebles y decoración para cada espacio de tu casa"}</p>
      </div>

      <div className="no-scrollbar -mx-5 mt-6 flex snap-x gap-2 overflow-x-auto px-5 sm:mt-8 lg:mx-0 lg:flex-wrap lg:px-0">
        <Link
          href="/tienda"
          className={`press inline-flex h-10 shrink-0 items-center gap-1 rounded-full border px-4 text-sm ${!active ? "border-ink bg-ink text-white" : "border-line bg-paper text-ink/75 hover:border-ink/40"}`}
        >
          Todos
        </Link>
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={`/tienda/${c.slug}`}
            className={`press inline-flex h-10 shrink-0 items-center gap-1 rounded-full border px-4 text-sm ${active?.slug === c.slug ? "border-ink bg-ink text-white" : "border-line bg-paper text-ink/75 hover:border-ink/40"}`}
          >
            {c.name} <span className="opacity-60">{c.productCount}</span>
          </Link>
        ))}
      </div>

      <div className="mt-6">
        <Suspense fallback={<ProductGridSkeleton />}>
          <Results searchParams={searchParams} category={active?.slug} />
        </Suspense>
      </div>
    </div>
  );
}
