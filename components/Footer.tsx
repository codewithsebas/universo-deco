import Link from "next/link";
import { Logo } from "./Header";
import { PaymentLogoRow } from "./PaymentLogos";
import SocialLinks from "./SocialLinks";
import type { Category, StoreInfo } from "@/lib/types";

export default function Footer({ categories, store }: { categories: Category[]; store: StoreInfo }) {
  return (
    <footer className="mt-auto border-t border-line bg-sand/60">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-5 lg:px-8">
        <div className="lg:col-span-2">
          <Logo className="text-3xl" />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
            Muebles y decoración para hogares cálidos. Visítanos en el local o compra en línea con envíos a toda Colombia.
          </p>
          {store.address && <p className="mt-6 text-sm text-ink/80">{[store.address, store.city].filter(Boolean).join(", ")}</p>}
          {store.hours && <p className="text-sm text-muted">{store.hours}</p>}
          {(store.phone || store.email) && <p className="mt-2 text-sm text-muted">{[store.phone, store.email].filter(Boolean).join(" · ")}</p>}
          {(store.instagramUrl || store.facebookUrl) && (
            <div className="mt-6">
              <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold">Síguenos</div>
              <SocialLinks instagram={store.instagramUrl} facebook={store.facebookUrl} />
            </div>
          )}
        </div>
        <div>
          <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold">Tienda</h4>
          <ul className="space-y-2 text-sm text-ink/75">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/tienda/${c.slug}`} className="transition-colors hover:text-gold">{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold">Compra con confianza</h4>
          <ul className="space-y-2 text-sm text-ink/75">
            <li>Envío a toda Colombia, gratis desde ${new Intl.NumberFormat("es-CO").format(store.freeShippingFrom)}</li>
            <li>Recoge sin costo en el local</li>
            <li>Garantía de 1 año en estructura</li>
            <li>Cambios por defectos de fábrica</li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold">Pagos seguros</h4>
          <PaymentLogoRow names={["pse", "nequi", "visa", "mastercard", "daviplata", "bancolombia"]} />
          <p className="mt-3 text-xs text-muted">Pagos en línea procesados por Wompi.</p>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-xs text-muted sm:flex-row sm:justify-between lg:px-8">
          <span>© {2026} {store.name}. Todos los derechos reservados.</span>
          <Link href="/panel" className="transition-colors hover:text-gold">Acceso del equipo</Link>
        </div>
      </div>
    </footer>
  );
}
