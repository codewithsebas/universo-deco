import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import ProductDetail from "@/components/ProductDetail";
import ProductCard from "@/components/ProductCard";
import { getProductBySlug, getProducts, getRelated, getStoreInfo } from "@/lib/catalog";

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/producto/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  return p
    ? { title: p.name, description: p.short, openGraph: { images: p.image ? [p.image] : [] } }
    : { title: "Producto" };
}

// La página no lee el slug arriba: lo hace dentro de <Suspense>, así Next.js puede prefetchear
// un mismo esqueleto para todos los enlaces a productos y la navegación se siente instantánea.
export default function ProductoPage({ params }: PageProps<"/producto/[slug]">) {
  return (
    <Suspense fallback={<ProductPageSkeleton />}>
      <ProductView params={params} />
    </Suspense>
  );
}

async function ProductView({ params }: { params: PageProps<"/producto/[slug]">["params"] }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const [more, store] = await Promise.all([getRelated(product), getStoreInfo()]);

  return (
    <>
      <ProductDetail key={product.id} product={product} whatsapp={store.whatsapp} freeShippingFrom={store.freeShippingFrom} />
      {more.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
          <h2 className="font-serif text-3xl sm:text-4xl">
            También te puede <span className="font-brand text-gold">gustar</span>
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {more.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

/** Esqueleto con la misma forma que la ficha del producto, para que no salte al cargar. */
function ProductPageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-5 pt-4 sm:pt-8 lg:px-8" aria-busy="true" aria-label="Cargando producto">
      <div className="h-4 w-48 animate-pulse rounded bg-sand" />
      <div className="mt-3 grid grid-cols-1 gap-8 sm:mt-6 md:grid-cols-2 md:gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="-mx-5 aspect-square animate-pulse bg-sand sm:mx-0 sm:aspect-[5/4] sm:rounded-3xl md:aspect-[4/5] lg:aspect-[5/4]" />
        <div className="space-y-4 lg:pt-2">
          <div className="h-3 w-20 animate-pulse rounded bg-sand" />
          <div className="h-10 w-3/4 animate-pulse rounded bg-sand" />
          <div className="h-4 w-full animate-pulse rounded bg-sand" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-sand" />
          <div className="h-8 w-40 animate-pulse rounded bg-sand pt-6" />
          <div className="flex gap-2.5 pt-4">
            <div className="size-9 animate-pulse rounded-full bg-sand" />
            <div className="size-9 animate-pulse rounded-full bg-sand" />
          </div>
          <div className="h-12 w-full animate-pulse rounded-full bg-sand" />
          <div className="h-12 w-full animate-pulse rounded-full bg-sand" />
        </div>
      </div>
    </div>
  );
}
