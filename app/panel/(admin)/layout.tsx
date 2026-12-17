import type { Metadata } from "next";
import { Suspense } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s · Panel · Universo Deco" },
  robots: { index: false, follow: false },
};

// El panel depende de la sesión en cada petición.
export const instant = false;

async function Gate({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  return <AdminShell staff={{ fullName: staff.fullName, email: staff.email, role: staff.role }}>{children}</AdminShell>;
}

function ShellSkeleton() {
  return (
    <div className="min-h-screen bg-cream lg:grid lg:grid-cols-[264px_1fr]">
      <div className="hidden bg-ink lg:block" />
      <div className="space-y-4 p-10">
        <div className="h-10 w-64 animate-pulse rounded-xl bg-sand" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-sand" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-2xl bg-sand" />
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/panel">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
