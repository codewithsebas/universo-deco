"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { useCart } from "./CartProvider";
import { BagIcon, CloseIcon, MenuIcon, SearchIcon } from "./Icons";
import SocialLinks from "./SocialLinks";
import { Input } from "@/components/ui/input";
import BrandLogo from "./BrandLogo";

const MAIN_NAV = ["salas", "comedores", "alcobas", "decoracion"];

type NavItem = { href: string; label: string };

function NavLinks({ nav, pathname }: { nav: NavItem[]; pathname: string }) {
  const isActive = (href: string) =>
    href === "/tienda"
      ? pathname === "/tienda"
      : href !== "/#visitanos" && pathname.startsWith(href);
  return nav.map((n) => (
    <Link
      key={n.href}
      href={n.href}
      className={`relative py-1 outline-none transition-colors hover:text-gold focus-visible:text-gold focus-visible:after:scale-x-100 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-gold after:transition-transform hover:after:scale-x-100 ${
        isActive(n.href) ? "text-white after:scale-x-100" : ""
      }`}
    >
      {n.label}
    </Link>
  ));
}

/** El estado activo depende de la URL: se resuelve en el cliente sin bloquear el prerender. */
function ActiveNavLinks({ nav }: { nav: NavItem[] }) {
  return <NavLinks nav={nav} pathname={usePathname()} />;
}

export default function Header({
  categories,
  social,
}: {
  categories: { slug: string; name: string }[];
  social: { instagram: string; facebook: string };
}) {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  // Punto desde donde nace la burbuja del menú móvil (el centro del botón de menú).
  const [origin, setOrigin] = useState({ x: 40, y: 60, r: 1000 });
  const [searching, setSearching] = useState(false);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [bump, setBump] = useState(0);
  const prevCount = useRef(count);

  const nav = [
    { href: "/tienda", label: "Tienda" },
    ...categories
      .filter((c) => MAIN_NAV.includes(c.slug))
      .map((c) => ({ href: `/tienda/${c.slug}`, label: c.name })),
    { href: "/#visitanos", label: "Visítanos" },
  ];

  useEffect(() => {
    if (count > prevCount.current) setBump((b) => b + 1);
    prevCount.current = count;
  }, [count]);

  useEffect(() => {
    if (searching) inputRef.current?.focus();
  }, [searching]);

  const mobileLinks = [
    { href: "/", label: "Inicio" },
    { href: "/tienda", label: "Toda la tienda" },
    ...categories.map((c) => ({ href: `/tienda/${c.slug}`, label: c.name })),
    { href: "/carrito", label: `Carrito (${count})` },
  ];

  // El header se esconde al bajar y vuelve a aparecer en cuanto se sube un poco.
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - last;
        if (y < 80) setHidden(false);
        else if (delta > 6) setHidden(true);
        else if (delta < -6) setHidden(false);
        if (Math.abs(delta) > 6 || y < 80) last = y;
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Con el menú abierto la página de atrás no se desplaza.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearching(false);
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b border-white/10 bg-black text-white transition-[translate] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] [&_a]:outline-none [&_button]:outline-none [&_a:focus-visible]:bg-white/10 [&_button:focus-visible]:bg-white/10 ${
        // Sin "translate" cuando se ve: un transform volvería al header el contenedor del menú móvil (position: fixed).
        hidden && !open && !searching ? "-translate-y-full" : ""
      }`}
    >
      {/* Móvil y tablet: menú | logo centrado | acciones. Escritorio: logo, navegación y acciones en fila. */}
      <div className="mx-auto grid h-12 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 max-[359px]:grid-cols-[auto_1fr_auto] max-[359px]:gap-1 sm:h-14 sm:px-5 lg:flex lg:h-16 lg:justify-between lg:gap-6 lg:px-8">
        <button
          className="press grid size-11 place-items-center justify-self-start rounded-full hover:bg-white/10 lg:hidden"
          aria-label="Abrir menú"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const x = r.left + r.width / 2;
            const y = r.top + r.height / 2;
            // Radio justo para cubrir toda la pantalla desde el botón: así la burbuja se mueve desde el primer instante.
            setOrigin({ x, y, r: Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 8 });
            setOpen(true);
          }}
        >
          <MenuIcon />
        </button>

        <Link
          href="/"
          aria-label="Universo Deco, inicio"
          className="justify-self-center py-2 transition-opacity hover:opacity-80"
        >
          <BrandLogo
            className="text-[13px] text-white min-[360px]:text-[14px] min-[400px]:text-[15px] sm:text-[17px] lg:text-[22px]"
            taglineClassName="hidden sm:block"
          />
        </Link>

        <nav className="hidden items-center gap-8 text-[15px] text-white/75 lg:flex">
          <Suspense fallback={<NavLinks nav={nav} pathname="" />}>
            <ActiveNavLinks nav={nav} />
          </Suspense>
        </nav>

        <div className="flex items-center justify-self-end text-white/80 sm:gap-1">
          <button
            onClick={() => setSearching((s) => !s)}
            aria-label="Buscar productos"
            aria-expanded={searching}
            className="press grid size-11 place-items-center rounded-full hover:bg-white/10 hover:text-gold"
          >
            <SearchIcon />
          </button>
          <Link
            href="/carrito"
            aria-label={`Carrito, ${count} productos`}
            className="press relative grid size-11 place-items-center rounded-full hover:bg-white/10 hover:text-gold"
          >
            <BagIcon />
            {count > 0 && (
              <span
                key={bump}
                className="animate-pop absolute right-1 top-1 grid size-[18px] place-items-center rounded-full bg-gold text-[10px] font-semibold text-white"
              >
                {count > 99 ? "99+" : count}
              </span>
            )}
          </Link>
        </div>
      </div>

      {searching && (
        <div className="animate-fade-in border-t border-white/10 bg-paper text-ink">
          <form
            className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3 sm:gap-3 sm:px-5 sm:py-4"
            onSubmit={(e) => {
              e.preventDefault();
              const q =
                new FormData(e.currentTarget).get("q")?.toString().trim() ?? "";
              setSearching(false);
              router.push(q ? `/tienda?q=${encodeURIComponent(q)}` : "/tienda");
            }}
          >
            <SearchIcon className="hidden size-5 shrink-0 text-gold sm:block" />
            <Input
              ref={inputRef}
              name="q"
              type="search"
              placeholder="Busca sofás, lámparas, referencias…"
              aria-label="Buscar en la tienda"
              className="h-11 min-w-0 flex-1 rounded-full border-transparent bg-cream px-4 shadow-none placeholder:text-muted sm:px-5"
            />
            <button className="press h-11 shrink-0 rounded-full bg-ink px-5 text-sm font-medium text-white hover:bg-gold">
              Buscar
            </button>
          </form>
        </div>
      )}

      {/* Menú móvil: siempre montado para poder animar la entrada y la salida */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${open ? "visible" : "invisible transition-[visibility] delay-500"}`}
        role="dialog"
        aria-modal="true"
        aria-label="Menú"
        aria-hidden={!open}
        inert={!open}
      >
        <div
          className={`absolute inset-0 bg-ink/45 backdrop-blur-[2px] transition-opacity duration-500 ${open ? "opacity-100" : "opacity-0"}`}
          onClick={() => setOpen(false)}
        />
        <div
          className={`absolute inset-0 flex flex-col bg-paper px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 text-ink transition-[clip-path] sm:px-8 ${
            open ? "duration-700 ease-[cubic-bezier(0.65,0,0.35,1)]" : "duration-500 ease-[cubic-bezier(0.55,0,0.75,0.2)]"
          }`}
          style={{ clipPath: `circle(${open ? origin.r : 0}px at ${origin.x}px ${origin.y}px)` }}
        >
          <div className="flex items-center justify-between">
            <BrandLogo className="text-[18px] text-ink" />
            <button
              aria-label="Cerrar menú"
              onClick={() => setOpen(false)}
              className={`press -mr-2 grid size-11 place-items-center rounded-full transition-[opacity,transform,background-color] duration-500 hover:bg-sand ${
                open ? "rotate-0 opacity-100" : "-rotate-90 opacity-0"
              }`}
            >
              <CloseIcon className="size-6" />
            </button>
          </div>
          <nav className="no-scrollbar -mx-1 mt-6 flex min-h-0 flex-1 flex-col overflow-y-auto px-1">
            {mobileLinks.map((l, i) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                style={{ transitionDelay: open ? `${220 + i * 40}ms` : "0ms" }}
                className={`border-b border-line py-3 font-serif text-[22px] transition-[opacity,transform,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-gold ${
                  open ? "translate-x-0 opacity-100" : "-translate-x-4 opacity-0"
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div
            style={{ transitionDelay: open ? `${220 + mobileLinks.length * 40}ms` : "0ms" }}
            className={`transition-[opacity,transform] duration-500 ${open ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`}
          >
            <SocialLinks instagram={social.instagram} facebook={social.facebook} className="pt-6" />
          </div>
        </div>
      </div>
    </header>
  );
}
