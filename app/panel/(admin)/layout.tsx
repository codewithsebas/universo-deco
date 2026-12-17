import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s · Panel · Universo Deco" },
  robots: { index: false, follow: false },
};

// El panel depende de la sesión en cada petición.
export const instant = false;

async function Gate({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  // Recuerda si el usuario dejó la barra lateral expandida o contraída.
  const defaultOpen = (await cookies()).get("sidebar_state")?.value !== "false";
  return (
    <AdminShell staff={{ fullName: staff.fullName, email: staff.email, role: staff.role }} defaultOpen={defaultOpen}>
      {children}
    </AdminShell>
  );
}

function ShellSkeleton() {
  return (
    <div data-panel className="min-h-screen bg-cream md:grid md:grid-cols-[18rem_1fr]">
      <div className="hidden bg-black md:block" />
      <div>
        <div className="h-14 border-b border-line" />
        <div className="space-y-4 p-4 sm:p-6 lg:p-10">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-80 rounded-2xl" />
        </div>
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
