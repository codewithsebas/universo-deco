import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import AuthShell from "@/components/admin/AuthShell";
import RegisterForm from "@/components/admin/RegisterForm";
import { hasAnyStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Configurar el panel", robots: { index: false } };

async function Gate() {
  if (await hasAnyStaff()) redirect("/panel/login");
  return <RegisterForm />;
}

export default function RegistroPage() {
  return (
    <AuthShell title="Configura tu panel" subtitle="Crea la cuenta del propietario. Después podrás invitar al resto del equipo.">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-sand" />}>
        <Gate />
      </Suspense>
    </AuthShell>
  );
}
