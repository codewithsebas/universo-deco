"use client";

import { useEffect, useState } from "react";

/**
 * Barra fija inferior (móvil/tablet): visible mientras el elemento observado no esté a la vista
 * y el pie de página tampoco, para no tapar el contenido final.
 * `when: "past"` la muestra solo después de haber pasado el elemento; `"hidden"` siempre que no se vea.
 * Se calcula con la posición real en cada desplazamiento (una vez por cuadro), así un
 * desplazamiento rápido que "salta" el elemento también se detecta.
 * Devuelve `ref` (pásalo como ref del elemento) y `show`.
 */
export function useStickyBar(when: "past" | "hidden" = "hidden") {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!el) return;
    const footer = document.querySelector("footer");
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const away = when === "past" ? r.bottom < 0 : r.bottom < 0 || r.top > vh;
      const atFooter = footer ? footer.getBoundingClientRect().top < vh : false;
      setShow(away && !atFooter);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
      setShow(false);
    };
  }, [el, when]);
  return { ref: setEl, show };
}
