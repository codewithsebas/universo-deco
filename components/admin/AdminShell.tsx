"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useTransition } from "react";
import {
  BadgePercent, BarChart3, Boxes, ChevronsUpDown, CreditCard, ExternalLink, LayoutDashboard, LogOut, Package, ReceiptText,
  ScanBarcode, Settings, ShieldCheck, ShoppingBag, Store, Tags, Users,
} from "lucide-react";
import BrandLogo, { InfinityMark } from "@/components/BrandLogo";
import { logout } from "@/lib/actions/auth";
import { MODULES, ROLE_MODULES, type ModuleKey } from "@/lib/permissions";
import { ROLE_LABEL } from "@/lib/format";
import type { StaffRole } from "@/lib/database.types";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, SidebarTrigger, useSidebar,
} from "@/components/ui/sidebar";
import { Spinner } from "./ui";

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

type StaffInfo = { fullName: string; email: string; role: StaffRole };

function isActive(href: string, pathname: string) {
  return href === "/panel" ? pathname === "/panel" : pathname.startsWith(href);
}

function NavGroups({ role }: { role: StaffRole }) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const allowed = ROLE_MODULES[role];
  return GROUPS.map((g) => {
    const items = g.items.filter((m) => allowed.includes(m));
    if (!items.length) return null;
    return (
      <SidebarGroup key={g.label}>
        <SidebarGroupLabel className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-white/40">{g.label}</SidebarGroupLabel>
        <SidebarMenu>
          {items.map((m) => {
            const { href, label } = MODULES[m];
            const Icon = ICONS[m];
            const active = isActive(href, pathname);
            return (
              <SidebarMenuItem key={m}>
                <SidebarMenuButton
                  asChild
                  isActive={active}
                  tooltip={label}
                  className="relative h-9 rounded-xl transition-[background-color,color,padding,transform] duration-200 hover:translate-x-0.5 data-[active=true]:font-medium"
                >
                  <Link href={href} onClick={() => isMobile && setOpenMobile(false)}>
                    <span
                      className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-white transition-all duration-300 group-data-[collapsible=icon]:hidden ${active ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0"}`}
                    />
                    <Icon className="transition-transform duration-200 group-hover/menu-item:scale-110" />
                    <span>{label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroup>
    );
  });
}

function UserMenu({ staff }: { staff: StaffInfo }) {
  const { isMobile } = useSidebar();
  const [pending, start] = useTransition();
  const name = staff.fullName || staff.email;
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" className="rounded-xl data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground">
              <Avatar className="size-8 rounded-full">
                <AvatarFallback className="bg-white text-sm font-semibold text-black">{name.slice(0, 1).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-medium text-white">{name}</span>
                <span className="truncate text-xs text-white/50">{ROLE_LABEL[staff.role]}</span>
              </div>
              <ChevronsUpDown className="ml-auto size-4 text-white/50" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side={isMobile ? "top" : "right"} align="end" sideOffset={8} className="w-60 rounded-xl">
            <DropdownMenuLabel className="font-normal">
              <div className="text-sm font-medium">{name}</div>
              <div className="truncate text-xs text-muted">{staff.email}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link href="/" target="_blank">
                  <Store /> Ver tienda online <ExternalLink className="ml-auto size-3.5 text-muted" />
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={pending}
              onSelect={(e) => {
                e.preventDefault();
                start(() => logout());
              }}
            >
              {pending ? <Spinner /> : <LogOut />} Cerrar sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function Crumbs() {
  const pathname = usePathname();
  const entry = (Object.values(MODULES) as { label: string; href: string }[])
    .filter((m) => m.href !== "/panel" && pathname.startsWith(m.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const deeper = entry && pathname.length > entry.href.length;
  const sub = pathname.endsWith("/nuevo") ? "Nuevo" : "Detalle";
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem className="hidden sm:block">
          {entry ? <BreadcrumbLink asChild><Link href="/panel">Panel</Link></BreadcrumbLink> : <BreadcrumbPage>Dashboard</BreadcrumbPage>}
        </BreadcrumbItem>
        {entry && (
          <Fragment>
            <BreadcrumbSeparator className="hidden sm:block" />
            <BreadcrumbItem>
              {deeper ? <BreadcrumbLink asChild><Link href={entry.href}>{entry.label}</Link></BreadcrumbLink> : <BreadcrumbPage>{entry.label}</BreadcrumbPage>}
            </BreadcrumbItem>
            {deeper && (
              <Fragment>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{sub}</BreadcrumbPage>
                </BreadcrumbItem>
              </Fragment>
            )}
          </Fragment>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export default function AdminShell({ staff, defaultOpen = true, children }: { staff: StaffInfo; defaultOpen?: boolean; children: React.ReactNode }) {
  return (
    <SidebarProvider defaultOpen={defaultOpen} data-panel className="bg-cream">
      <Sidebar collapsible="icon" className="border-r-0">
        <SidebarHeader className="px-3 pb-2 pt-5">
          <Link href="/panel" className="flex h-12 items-center px-1 text-white transition-opacity hover:opacity-80" aria-label="Universo Deco, inicio del panel">
            <BrandLogo className="text-[19px] transition-opacity duration-200 group-data-[collapsible=icon]:hidden" />
            <InfinityMark className="hidden h-5 w-auto group-data-[collapsible=icon]:block" />
          </Link>
        </SidebarHeader>
        <SidebarContent className="no-scrollbar gap-1 px-1">
          <NavGroups role={staff.role} />
        </SidebarContent>
        <SidebarFooter className="p-3">
          <UserMenu staff={staff} />
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="min-w-0 bg-cream">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-cream/80 px-4 backdrop-blur-md transition-[height] sm:px-6 lg:px-10">
          <SidebarTrigger className="-ml-1.5 rounded-full" />
          <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
          <Crumbs />
          <Button asChild variant="ghost" size="sm" className="ml-auto hidden sm:inline-flex">
            <Link href="/" target="_blank">
              <Store /> Ver tienda
            </Link>
          </Button>
        </header>
        <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-[1280px]">{children}</div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
