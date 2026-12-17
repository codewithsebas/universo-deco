"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { useCart } from "./CartProvider";
import { BagIcon, CloseIcon, MenuIcon, SearchIcon } from "./Icons";
import SocialLinks from "./SocialLinks";

export function Logo({ className = "text-2xl" }: { className?: string }) {
  return (
    <span className={`font-brand leading-none tracking-tight ${className}`}>
      Universo <span className="text-gold">Deco</span>
    </span>
  );
}

const MAIN_NAV = ["salas", "comedores", "alcobas", "decoracion"];

type NavItem = { href: string; label: string };

function NavLinks({ nav, pathname }: { nav: NavItem[]; pathname: string }) {
  const isActive = (href: string) => (href === "/tienda" ? pathname === "/tienda" : href !== "/#visitanos" && pathname.startsWith(href));
  return nav.map((n) => (
    <Link
      key={n.href}
      href={n.href}
      className={`relative py-1 transition-colors hover:text-gold after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-gold after:transition-transform hover:after:scale-x-100 ${
        isActive(n.href) ? "text-ink after:scale-x-100" : ""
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

export default function Header({ categories, social }: { categories: { slug: string; name: string }[]; social: { instagram: string; facebook: string } }) {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [bump, setBump] = useState(0);
  const prevCount = useRef(count);

  const nav = [
    { href: "/tienda", label: "Tienda" },
    ...categories.filter((c) => MAIN_NAV.includes(c.slug)).map((c) => ({ href: `/tienda/${c.slug}`, label: c.name })),
    { href: "/#visitanos", label: "Visítanos" },
  ];

  useEffect(() => {
    if (count > prevCount.current) setBump((b) => b + 1);
    prevCount.current = count;
  }, [count]);

  useEffect(() => {
    if (searching) inputRef.current?.focus();
  }, [searching]);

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
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 lg:h-20 lg:px-8">
        <button className="press -ml-2 rounded-full p-2 hover:bg-sand lg:hidden" aria-label="Abrir menú" onClick={() => setOpen(true)}>
          <MenuIcon />
        </button>

        <Link href="/" aria-label="Universo Deco, inicio" className="transition-opacity hover:opacity-80">
          <Logo className="text-[22px] lg:text-[26px]" />
        </Link>

        <nav className="hidden items-center gap-8 text-[15px] text-ink/80 lg:flex">
          <Suspense fallback={<NavLinks nav={nav} pathname="" />}>
            <ActiveNavLinks nav={nav} />
          </Suspense>
        </nav>

        <div className="flex items-center gap-1 text-ink/80">
          <button
            onClick={() => setSearching((s) => !s)}
            aria-label="Buscar productos"
            aria-expanded={searching}
            className="press rounded-full p-2 hover:bg-sand hover:text-gold"
          >
            <SearchIcon />
          </button>
          <Link href="/carrito" aria-label={`Carrito, ${count} productos`} className="press relative rounded-full p-2 hover:bg-sand hover:text-gold">
            <BagIcon />
            {count > 0 && (
              <span
                key={bump}
                className="animate-pop absolute right-0 top-0 grid size-[18px] place-items-center rounded-full bg-gold text-[10px] font-semibold text-white"
              >
                {count > 99 ? "99+" : count}
              </span>
            )}
          </Link>
        </div>
      </div>

      {searching && (
        <div className="animate-fade-in border-t border-line bg-paper">
          <form
            className="mx-auto flex max-w-3xl items-center gap-3 px-5 py-4"
            onSubmit={(e) => {
              e.preventDefault();
              const q = new FormData(e.currentTarget).get("q")?.toString().trim() ?? "";
              setSearching(false);
              router.push(q ? `/tienda?q=${encodeURIComponent(q)}` : "/tienda");
            }}
          >
            <SearchIcon className="size-5 text-gold" />
            <input
              ref={inputRef}
              name="q"
              type="search"
              placeholder="Busca sofás, lámparas, referencias…"
              aria-label="Buscar en la tienda"
              className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-muted"
            />
            <button className="press rounded-full bg-ink px-5 py-2 text-sm font-medium text-white hover:bg-gold">Buscar</button>
          </form>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          <div className="animate-fade-in absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <div className="animate-slide-in-left absolute inset-y-0 left-0 flex w-[82%] max-w-sm flex-col bg-paper p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <Logo className="text-2xl" />
              <button aria-label="Cerrar menú" onClick={() => setOpen(false)} className="press rounded-full p-1 hover:bg-sand">
                <CloseIcon className="size-6" />
              </button>
            </div>
            <nav className="mt-10 flex flex-col gap-1 overflow-y-auto">
              <Link href="/" onClick={() => setOpen(false)} className="border-b border-line py-3 font-serif text-xl hover:text-gold">
                Inicio
              </Link>
              <Link href="/tienda" onClick={() => setOpen(false)} className="border-b border-line py-3 font-serif text-xl hover:text-gold">
                Toda la tienda
              </Link>
              {categories.map((c) => (
                <Link key={c.slug} href={`/tienda/${c.slug}`} onClick={() => setOpen(false)} className="border-b border-line py-3 font-serif text-xl hover:text-gold">
                  {c.name}
                </Link>
              ))}
              <Link href="/carrito" onClick={() => setOpen(false)} className="border-b border-line py-3 font-serif text-xl hover:text-gold">
                Carrito ({count})
              </Link>
            </nav>
            <SocialLinks instagram={social.instagram} facebook={social.facebook} className="mt-auto pt-6" />
          </div>
        </div>
      )}
    </header>
  );
}
