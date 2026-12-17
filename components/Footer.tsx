import Link from "next/link";
import BrandLogo from "./BrandLogo";
import { PaymentLogoRow } from "./PaymentLogos";
import SocialLinks from "./SocialLinks";
import StorefrontIllustration from "./StorefrontIllustration";
import SideDecor from "./SideDecor";
import { ArrowIcon, ChatIcon } from "./Icons";
import type { Category, StoreInfo } from "@/lib/types";

const heading = "mb-3 text-sm font-semibold text-ink sm:mb-4";
const link = "inline-block py-0.5 text-[15px] text-ink/70 transition-colors hover:text-gold sm:py-1";

/** Pie de página a pantalla completa: información arriba y la fachada del local dibujada abajo. */
export default function Footer({ categories, store }: { categories: Category[]; store: StoreInfo }) {
  const address = [store.address, store.city].filter(Boolean).join(", ");
  const phone = store.whatsapp || store.phone;
  const waLink = phone ? `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent("Hola Universo Deco, quiero asesoría.")}` : null;
  const mapsLink = address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Universo Deco, ${address}`)}` : null;

  return (
    <footer className="relative mt-auto flex min-h-[100svh] flex-col overflow-hidden border-t border-line bg-cream lg:h-[100svh] lg:min-h-[640px]">
      {/* Franja superior con los colores de la marca */}
      <div className="h-1.5 w-full shrink-0 bg-[repeating-linear-gradient(90deg,var(--color-gold)_0_48px,var(--color-ink)_48px_96px,var(--color-gold-soft)_96px_144px)]" aria-hidden />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-5 pt-6 sm:pt-10 lg:px-8 lg:pt-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-6 sm:gap-y-10 md:grid-cols-4 lg:grid-cols-[1.5fr_1.1fr_1fr_1fr]">
          {/* Marca + WhatsApp */}
          <div className="col-span-2 max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:justify-between max-sm:gap-4 md:col-span-4 lg:col-span-1">
            <BrandLogo className="text-[24px] text-ink" />
            <p className="mt-4 hidden max-w-sm text-[15px] leading-relaxed text-muted sm:block">
              Muebles y decoración para hogares cálidos. Visítanos en el local o compra en línea con envíos a toda Colombia.
            </p>
            {waLink && (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="group mt-5 flex max-w-sm items-center overflow-hidden rounded-2xl border border-line bg-paper shadow-[0_10px_30px_-20px_rgba(60,40,20,.4)] transition-colors hover:border-gold/60"
              >
                <span className="flex flex-1 items-center gap-2.5 px-4 py-3 text-sm text-muted">
                  <ChatIcon className="size-5 text-gold" /> Escríbenos por WhatsApp
                </span>
                <span className="flex items-center gap-2 self-stretch bg-ink px-4 text-sm font-semibold text-white transition-colors group-hover:bg-gold">
                  Escribir <ArrowIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </a>
            )}
            {(store.instagramUrl || store.facebookUrl) && (
              <SocialLinks instagram={store.instagramUrl} facebook={store.facebookUrl} className="sm:mt-5" />
            )}
          </div>

          <div className="col-span-2 md:col-span-2 lg:col-span-1">
            <h4 className={heading}>Tienda</h4>
            <ul className="grid grid-cols-2 gap-x-6">
              <li>
                <Link href="/tienda" className={link}>Toda la tienda</Link>
              </li>
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link href={`/tienda/${c.slug}`} className={link}>{c.name}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className={heading}>Compra con confianza</h4>
            <ul className="space-y-1.5 text-[15px] text-ink/70">
              <li>Envíos a toda Colombia, gratis desde ${new Intl.NumberFormat("es-CO").format(store.freeShippingFrom)}</li>
              <li>Recoge sin costo en el local</li>
              <li>Garantía de 1 año en estructura</li>
            </ul>
            <PaymentLogoRow size="sm" className="mt-4 max-sm:hidden" names={["pse", "nequi", "visa", "mastercard", "daviplata"]} />
          </div>

          <div>
            <h4 className={heading}>Visítanos</h4>
            {address && <p className="text-[15px] leading-relaxed text-ink/70">{address}</p>}
            {store.hours && <p className="mt-1.5 text-[15px] leading-relaxed text-ink/70">{store.hours}</p>}
            {(store.phone || store.email) && (
              <p className="mt-1.5 break-words text-[15px] text-ink/70">{[store.phone, store.email].filter(Boolean).join(" · ")}</p>
            )}
            {mapsLink && (
              <a href={mapsLink} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-semibold text-gold hover:text-gold-dark">
                Cómo llegar <ArrowIcon className="size-4" />
              </a>
            )}
          </div>
        </div>

        {/* Barra inferior */}
        <div className="mt-5 flex flex-col items-center gap-2 border-t border-line py-3 text-center text-[13px] text-muted sm:mt-8 sm:gap-3 sm:py-5 sm:text-sm sm:flex-row sm:justify-between sm:text-left">
          <span>
            © 2026 {store.name}
            {" "}·{" "}
            <span className="whitespace-nowrap">
              Desarrollado por{" "}
              <a
              href="https://www.instagram.com/codewithsebas/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-ink underline-offset-4 transition-colors hover:text-gold hover:underline"
            >
                Joab Giraldo
              </a>
            </span>
          </span>
          <a href="#" className="group inline-flex items-center gap-2.5 font-semibold text-ink">
            Volver arriba
            <span className="grid size-8 place-items-center rounded-full border border-ink/25 transition-colors group-hover:border-gold group-hover:bg-gold group-hover:text-white sm:size-9">
              <ArrowIcon className="size-4 -rotate-90" />
            </span>
          </a>
        </div>
      </div>

      {/* Fachada del local entre muebles del catálogo, apoyada en el fondo.
          Escritorio: todo a la vista. Celular y tablet: la calle es más ancha que la pantalla
          y se recorre despacio de lado a lado (footer-pan en globals.css). */}
      <div className="relative mt-auto w-full shrink-0 overflow-hidden">
        <div className="footer-pan flex h-[146px] w-max items-end sm:h-[260px] lg:h-[min(34svh,300px)] lg:w-full">
          <SideDecor side="left" className="block h-full w-auto shrink-0 lg:min-w-0 lg:flex-1" />
          <StorefrontIllustration className="relative block h-full w-auto shrink-0" />
          <SideDecor side="right" className="block h-full w-auto shrink-0 lg:min-w-0 lg:flex-1" />
        </div>
      </div>
    </footer>
  );
}
