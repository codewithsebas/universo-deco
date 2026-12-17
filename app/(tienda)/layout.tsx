import { CartProvider } from "@/components/CartProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartToast from "@/components/CartToast";
import { getCategories, getStoreInfo } from "@/lib/catalog";

export default async function TiendaLayout({ children }: LayoutProps<"/">) {
  const [categories, store] = await Promise.all([getCategories(), getStoreInfo()]);
  return (
    <CartProvider>
      {/* En móvil el anuncio corre en una sola línea; desde tablet se muestra completo y centrado. */}
      <div className="announce overflow-hidden bg-white py-2 text-left text-[12px] text-black sm:px-4 sm:text-center sm:text-[12.5px]">
        <span className="announce-track">{store.announcement || "Envíos a toda Colombia · Recoge gratis en nuestro local · Paga con PSE, Nequi o tarjeta"}</span>
      </div>
      <Header categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} social={{ instagram: store.instagramUrl, facebook: store.facebookUrl }} />
      <main className="flex-1">{children}</main>
      <Footer categories={categories} store={store} />
      <CartToast />
    </CartProvider>
  );
}
