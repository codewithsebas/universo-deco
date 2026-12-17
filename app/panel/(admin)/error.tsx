"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function PanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="grid place-items-center rounded-2xl border border-line bg-paper px-6 py-20 text-center">
      <h1 className="font-serif text-3xl">No pudimos cargar esta sección</h1>
      <p className="mt-2 max-w-md text-sm text-muted">Ocurrió un error al consultar la base de datos. Intenta de nuevo; si persiste, revisa la conexión.</p>
      <Button className="mt-6" onClick={reset}>Reintentar</Button>
    </div>
  );
}
