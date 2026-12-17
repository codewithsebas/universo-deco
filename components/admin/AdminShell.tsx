"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BadgePercent, BarChart3, Boxes, CreditCard, LayoutDashboard, LogOut, Menu, Package, ReceiptText, ScanBarcode,
  Settings, ShieldCheck, ShoppingBag, Store, Tags, Users, X,
} from "lucide-react";
import { Logo } from "@/components/Header";
import { logout } from "@/lib/actions/auth";
import { MODULES, ROLE_MODULES, type ModuleKey } from "@/lib/permissions";
import { ROLE_LABEL } from "@/lib/format";
import type { StaffRole } from "@/lib/database.types";
import { cn } from "@/lib/utils";

const ICONS: Record<ModuleKey, typeof Store> = {
  dashboard: LayoutDashboard,
  ventas: ReceiptText,
  pedidos: ShoppingBag,
  clientes: Users,
  productos: Package,
  categorias: Tags,
  inventario: Boxes,
  escaner: ScanBarcode,
  descuentos: BadgePercent,
  pagos: CreditCard,
  reportes: BarChart3,
  usuarios: ShieldCheck,
  configuracion: Settings,
};

const GROUPS: { label: string; items: ModuleKey[] }[] = [
  { label: "General", items: ["dashboard", "reportes"] },
  { label: "Comercio", items: ["pedidos", "ventas", "clientes", "descuentos", "pagos"] },
  { label: "Catálogo", items: ["productos", "categorias", "inventario", "escaner"] },
  { label: "Ajustes", items: ["usuarios", "configuracion"] },
];

function Nav({ role, onNavigate }: { role: StaffRole; onNavigate?: () => void }) {
  const pathname = usePathname();
  const allowed = ROLE_MODULES[role];
  return (
    <nav className="space-y-6" aria-label="Panel">
      {GROUPS.map((g) => {
        const items = g.items.filter((m) => allowed.includes(m));
        if (!items.length) return null;
        return (
          <div key={g.label}>
            <div className="mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-white/40">{g.label}</div>
            <ul className="space-y-0.5">
              {items.map((m) => {
                const { href, label } = MODULES[m];
                const Icon = ICONS[m];
                const active = href === "/panel" ? pathname === "/panel" : pathname.startsWith(href);
                return (
                  <li key={m}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors",
                        active ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5 hover:text-white",
                      )}
                    >
                      <span className={cn("absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-gold transition-opacity", active ? "opacity-100" : "opacity-0")} />
                      <Icon className={cn("size-[18px] shrink-0 transition-colors", active ? "text-gold-soft" : "text-white/45 group-hover:text-gold-soft")} />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function UserCard({ name, email, role }: { name: string; email: string; role: StaffRole }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold font-serif text-white">{(name || email).slice(0, 1).toUpperCase()}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm text-white">{name || email}</div>
        <div className="text-xs text-white/50">{ROLE_LABEL[role]}</div>
      </div>
      <form action={logout}>
        <button className="press grid size-8 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white" aria-label="Cerrar sesión" title="Cerrar sesión">
          <LogOut className="size-4" />
        </button>
      </form>
    </div>
  );
}

export default function AdminShell({ staff, children }: { staff: { fullName: string; email: string; role: StaffRole }; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-cream lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-ink px-4 py-6 lg:flex">
        <Link href="/panel" className="px-3 text-white transition-opacity hover:opacity-80">
          <Logo className="text-[26px]" />
        </Link>
        <div className="no-scrollbar mt-8 flex-1 overflow-y-auto">
          <Nav role={staff.role} />
        </div>
        <Link href="/" target="_blank" className="mb-3 flex items-center gap-2 px-3 text-xs text-white/55 transition-colors hover:text-gold-soft">
          <Store className="size-4" /> Ver tienda online
        </Link>
        <UserCard name={staff.fullName} email={staff.email} role={staff.role} />
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-paper/90 px-4 backdrop-blur lg:hidden">
        <button onClick={() => setOpen(true)} className="press rounded-full p-2 hover:bg-sand" aria-label="Abrir menú">
          <Menu className="size-5" />
        </button>
        <Link href="/panel">
          <Logo className="text-xl" />
        </Link>
        <span className="w-9" />
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú del panel">
          <div className="animate-fade-in absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <div className="animate-slide-in-left absolute inset-y-0 left-0 flex w-[82%] max-w-xs flex-col bg-ink px-4 py-5">
            <div className="flex items-center justify-between px-3 text-white">
              <Logo className="text-2xl" />
              <button onClick={() => setOpen(false)} className="press rounded-full p-1.5 hover:bg-white/10" aria-label="Cerrar menú">
                <X className="size-5" />
              </button>
            </div>
            <div className="mt-6 flex-1 overflow-y-auto">
              <Nav role={staff.role} onNavigate={() => setOpen(false)} />
            </div>
            <UserCard name={staff.fullName} email={staff.email} role={staff.role} />
          </div>
        </div>
      )}

      <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-[1280px]">{children}</div>
      </main>
    </div>
  );
}
