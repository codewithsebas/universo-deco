import { CartProvider } from "@/components/CartProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartToast from "@/components/CartToast";
import { getCategories, getStoreInfo } from "@/lib/catalog";

export default async function TiendaLayout({ children }: LayoutProps<"/">) {
  const [categories, store] = await Promise.all([getCategories(), getStoreInfo()]);
  return (
    <CartProvider>
      <div className="bg-ink px-4 py-2 text-center text-[12.5px] text-white/85">
        {store.announcement || "Envíos a toda Colombia · Recoge gratis en nuestro local · Paga con PSE, Nequi o tarjeta"}
      </div>
      <Header categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} social={{ instagram: store.instagramUrl, facebook: store.facebookUrl }} />
      <main className="flex-1">{children}</main>
      <Footer categories={categories} store={store} />
      <CartToast />
    </CartProvider>
  );
}
