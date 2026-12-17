import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { listStaff } from "@/lib/admin-data";
import StaffManager from "@/components/admin/StaffManager";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Usuarios y permisos" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function UsuariosPage() {
  const staff = await requireStaff("usuarios");
  const list = await listStaff();
  return (
    <>
      <PageHeader title="Usuarios y permisos" description="Quién entra al panel y qué puede hacer cada rol." />
      <StaffManager staff={list} me={staff.userId} myRole={staff.role} />
    </>
  );
}
