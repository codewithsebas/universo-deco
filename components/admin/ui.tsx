import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import type { Tone } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function Spinner({ className = "" }: { className?: string }) {
  return <Loader2 className={cn("size-4 animate-spin", className)} aria-hidden />;
}

export function PageHeader({ title, description, actions, back }: { title: string; description?: string; actions?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="animate-fade-up mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && (
          <Button asChild variant="ghost" size="sm" className="group/back -ml-3 mb-1 h-7 text-xs text-muted hover:text-ink">
            <Link href={back.href}>
              <ArrowLeft className="transition-transform duration-200 group-hover/back:-translate-x-0.5" /> {back.label}
            </Link>
          </Button>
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
    <Card className={cn("animate-fade-up gap-0 overflow-hidden py-0 transition-shadow duration-300 hover:shadow-[0_18px_44px_-34px_rgba(0,0,0,.35)]", className)}>
      {(title || actions) && (
        <CardHeader className="items-center gap-0.5 border-b border-line px-5 py-4 [.border-b]:pb-4">
          {title && <CardTitle className="font-serif text-xl leading-tight font-normal">{title}</CardTitle>}
          {description && <CardDescription className="text-xs text-muted">{description}</CardDescription>}
          {actions && <CardAction className="flex items-center gap-2 self-center">{actions}</CardAction>}
        </CardHeader>
      )}
      <CardContent className={cn("px-0", bodyClassName)}>{children}</CardContent>
    </Card>
  );
}

export function StatCard({ label, value, hint, tone, icon }: { label: string; value: string; hint?: string; tone?: "ok" | "warn" | "danger"; icon?: React.ReactNode }) {
  return (
    <Card className="group gap-0 p-5 transition duration-300 hover:-translate-y-0.5 hover:border-ink/15 hover:shadow-[0_18px_40px_-28px_rgba(0,0,0,.4)]">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</span>
        {icon && <span className="grid size-8 place-items-center rounded-full bg-sand text-ink transition duration-300 group-hover:scale-110 group-hover:bg-ink group-hover:text-white [&_svg]:size-4">{icon}</span>}
      </div>
      <div className="mt-3 font-serif text-3xl tabular-nums leading-none">{value}</div>
      {hint && <div className={cn("mt-2 text-xs", tone === "danger" ? "text-danger" : tone === "warn" ? "text-gold-dark" : tone === "ok" ? "text-success" : "text-muted")}>{hint}</div>}
    </Card>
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
    <Badge variant="outline" className={cn("gap-1.5 rounded-full border-transparent px-2.5 py-1 text-xs font-medium transition-colors", TONES[tone])}>
      {dot && <span className="size-1.5 rounded-full bg-current opacity-70" />}
      {children}
    </Badge>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: React.ReactNode; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="animate-in fade-in-0 zoom-in-95 grid place-items-center px-6 py-14 text-center duration-500">
      {icon && <div className="grid size-16 place-items-center rounded-full bg-sand text-ink [&_svg]:size-7">{icon}</div>}
      <h3 className="mt-3 font-serif text-xl">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="animate-in fade-in-0 slide-in-from-top-1 text-xs text-danger duration-200" role="alert">
      {message}
    </p>
  );
}

export function Pagination({ page, pageSize, total, href }: { page: number; pageSize: number; total: number; href: (page: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm text-muted" aria-label="Paginación">
      <span>
        {from}–{to} de {total}
      </span>
      <div className="flex gap-2">
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={href(page - 1)}><ChevronLeft /> Anterior</Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled><ChevronLeft /> Anterior</Button>
        )}
        {page < pages ? (
          <Button asChild variant="outline" size="sm">
            <Link href={href(page + 1)}>Siguiente <ChevronRight /></Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>Siguiente <ChevronRight /></Button>
        )}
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
