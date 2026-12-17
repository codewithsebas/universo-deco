import Link from "next/link";

export default function ProductNotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="font-serif text-4xl">Este producto ya no está disponible</h1>
      <p className="mt-3 text-muted">Puede que se haya agotado o que lo hayamos retirado del catálogo.</p>
      <Link href="/tienda" className="press mt-8 inline-flex rounded-full bg-ink px-7 py-3.5 text-sm font-medium text-white hover:bg-gold">
        Ver la tienda
      </Link>
    </div>
  );
}
