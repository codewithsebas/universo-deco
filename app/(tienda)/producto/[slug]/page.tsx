import type { Metadata } from "next";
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

export default async function ProductoPage({ params }: PageProps<"/producto/[slug]">) {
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
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {more.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
