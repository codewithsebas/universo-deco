import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">Error 404</p>
      <h1 className="mt-4 font-serif text-4xl">No encontramos esta página</h1>
      <p className="mt-3 text-muted">Revisa la dirección o vuelve a la tienda.</p>
      <Link href="/tienda" className="press mt-8 inline-flex rounded-full bg-ink px-7 py-3.5 text-sm font-medium text-white hover:bg-gold">
        Ir a la tienda
      </Link>
    </div>
  );
}
