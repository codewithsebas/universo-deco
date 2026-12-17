"use client";

import { useEffect } from "react";

export default function TiendaError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="font-serif text-4xl">Algo salió mal</h1>
      <p className="mt-3 text-muted">No pudimos cargar esta sección. Revisa tu conexión e inténtalo de nuevo.</p>
      <button onClick={reset} className="press mt-8 rounded-full bg-ink px-7 py-3.5 text-sm font-medium text-white hover:bg-gold">
        Reintentar
      </button>
    </div>
  );
}
