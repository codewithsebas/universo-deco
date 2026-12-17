import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/Header";
import { photo } from "@/lib/images";

export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col justify-between bg-cream px-6 py-8 sm:px-12">
        <Link href="/" className="w-fit transition-opacity hover:opacity-80">
          <Logo className="text-2xl" />
        </Link>
        <div className="animate-fade-up mx-auto w-full max-w-sm py-12">
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">Panel administrativo</span>
          <h1 className="mt-3 font-serif text-4xl leading-tight">{title}</h1>
          <p className="mt-2 text-sm text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
        <p className="text-xs text-muted">© 2026 Universo Deco</p>
      </div>
      <div className="relative hidden lg:block">
        <Image src={photo("1616486338812-3dadae4b4ace", 1600)} alt="" fill sizes="55vw" className="object-cover" loading="eager" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
        <div className="absolute bottom-12 left-12 max-w-md text-white">
          <div className="font-serif text-4xl leading-tight">
            Un solo inventario para el <span className="font-brand text-gold-soft">local y la web</span>
          </div>
          <p className="mt-3 text-sm text-white/75">Pedidos, ventas, existencias y códigos de barras en un mismo lugar.</p>
        </div>
      </div>
    </div>
  );
}
