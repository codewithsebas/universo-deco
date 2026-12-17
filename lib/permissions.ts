import type { StaffRole } from "./database.types";

export const MODULES = {
  dashboard: { label: "Dashboard", href: "/panel" },
  ventas: { label: "Ventas", href: "/panel/ventas" },
  pedidos: { label: "Pedidos", href: "/panel/pedidos" },
  clientes: { label: "Clientes", href: "/panel/clientes" },
  productos: { label: "Productos", href: "/panel/productos" },
  categorias: { label: "Categorías", href: "/panel/categorias" },
  inventario: { label: "Inventario", href: "/panel/inventario" },
  escaner: { label: "Escáner", href: "/panel/escaner" },
  descuentos: { label: "Descuentos", href: "/panel/descuentos" },
  pagos: { label: "Métodos de pago", href: "/panel/pagos" },
  reportes: { label: "Reportes", href: "/panel/reportes" },
  usuarios: { label: "Usuarios y permisos", href: "/panel/usuarios" },
  configuracion: { label: "Configuración", href: "/panel/configuracion" },
} as const;

export type ModuleKey = keyof typeof MODULES;

const ALL = Object.keys(MODULES) as ModuleKey[];

export const ROLE_MODULES: Record<StaffRole, readonly ModuleKey[]> = {
  owner: ALL,
  admin: ALL,
  ventas: ["dashboard", "ventas", "pedidos", "clientes", "productos", "escaner", "descuentos"],
  bodega: ["dashboard", "productos", "categorias", "inventario", "escaner"],
};

export const ROLE_DESCRIPTION: Record<StaffRole, string> = {
  owner: "Acceso total, incluida la gestión de otros propietarios.",
  admin: "Acceso total al comercio y al equipo (excepto propietarios).",
  ventas: "Pedidos, ventas de mostrador, clientes, cupones y consulta de productos.",
  bodega: "Productos, categorías, inventario y escáner.",
};

export function can(role: StaffRole, module: ModuleKey) {
  return ROLE_MODULES[role].includes(module);
}

/** Acciones de escritura sobre productos: ventas solo consulta. */
export function canEditCatalog(role: StaffRole) {
  return role !== "ventas";
}
