import Link from "next/link";
import type { Tone } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Spinner({ className = "" }: { className?: string }) {
  return <span className={cn("inline-block size-4 animate-spin rounded-full border-2 border-current/30 border-t-current", className)} aria-hidden />;
}

export function PageHeader({ title, description, actions, back }: { title: string; description?: string; actions?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="animate-fade-up mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-2 inline-block text-xs text-muted transition-colors hover:text-gold">
            ← {back.label}
          </Link>
        )}
        <h1 className="font-serif text-3xl leading-tight sm:text-4xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, description, actions, children, className = "", bodyClassName = "p-5" }: { title?: string; description?: string; actions?: React.ReactNode; children: React.ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn("rounded-2xl border border-line bg-paper", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            {title && <h2 className="font-serif text-xl leading-tight">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function StatCard({ label, value, hint, tone, icon }: { label: string; value: string; hint?: string; tone?: "ok" | "warn" | "danger"; icon?: React.ReactNode }) {
  return (
    <div className="group rounded-2xl border border-line bg-paper p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-28px_rgba(60,40,20,.45)]">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</span>
        {icon && <span className="text-gold transition-transform group-hover:scale-110">{icon}</span>}
      </div>
      <div className="mt-3 font-serif text-3xl tabular-nums leading-none">{value}</div>
      {hint && <div className={cn("mt-2 text-xs", tone === "danger" ? "text-danger" : tone === "warn" ? "text-gold-dark" : tone === "ok" ? "text-success" : "text-muted")}>{hint}</div>}
    </div>
  );
}

const TONES: Record<Tone, string> = {
  ok: "bg-success/10 text-success",
  warn: "bg-gold-soft/50 text-gold-dark",
  danger: "bg-danger/10 text-danger",
  info: "bg-[#3b6a8f]/10 text-[#2f5a7a]",
  muted: "bg-sand text-muted",
  done: "bg-ink text-white",
};

export function StatusBadge({ tone, children, dot = true }: { tone: Tone; children: React.ReactNode; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium", TONES[tone])}>
      {dot && <span className="size-1.5 rounded-full bg-current opacity-70" />}
      {children}
    </span>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: React.ReactNode; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="animate-fade-in grid place-items-center px-6 py-14 text-center">
      {icon && <div className="text-gold [&_svg]:size-9">{icon}</div>}
      <h3 className="mt-3 font-serif text-xl">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="animate-fade-in text-xs text-danger" role="alert">
      {message}
    </p>
  );
}

export function Pagination({ page, pageSize, total, href }: { page: number; pageSize: number; total: number; href: (page: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const btn = "press rounded-full border border-line px-3.5 py-1.5 text-sm hover:border-ink/40";
  return (
    <nav className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm text-muted" aria-label="Paginación">
      <span>
        {from}–{to} de {total}
      </span>
      <div className="flex gap-2">
        {page > 1 ? <Link className={btn} href={href(page - 1)}>Anterior</Link> : <span className={cn(btn, "pointer-events-none opacity-40")}>Anterior</span>}
        {page < pages ? <Link className={btn} href={href(page + 1)}>Siguiente</Link> : <span className={cn(btn, "pointer-events-none opacity-40")}>Siguiente</span>}
      </div>
    </nav>
  );
}

export function KeyValue({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}
