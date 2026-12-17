import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import AuthShell from "@/components/admin/AuthShell";
import LoginForm from "@/components/admin/LoginForm";
import { getStaff, hasAnyStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Ingresar al panel", robots: { index: false } };

async function Gate() {
  if (await getStaff()) redirect("/panel");
  const bootstrap = !(await hasAnyStaff());
  return (
    <>
      <LoginForm />
      {bootstrap && (
        <p className="mt-6 rounded-xl border border-gold/40 bg-blush p-3 text-sm">
          Aún no hay usuarios en el panel.{" "}
          <Link href="/panel/registro" className="font-medium text-gold-dark underline-offset-4 hover:underline">
            Crea la cuenta del propietario
          </Link>
          .
        </p>
      )}
    </>
  );
}

export default function LoginPage() {
  return (
    <AuthShell title="Bienvenido de nuevo" subtitle="Ingresa con tu correo del equipo.">
      <Suspense fallback={<div className="h-56 animate-pulse rounded-2xl bg-sand" />}>
        <Gate />
      </Suspense>
    </AuthShell>
  );
}
