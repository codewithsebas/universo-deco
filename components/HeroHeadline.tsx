"use client";

import { useEffect, useState } from "react";

type Phrase = { lead: string; accent: string; tail: string; text: string };

/** Frases del banner. Cada una tiene la misma forma: línea normal, línea dorada, línea normal y un texto de apoyo. */
const PHRASES: Phrase[] = [
  {
    lead: "Muebles que",
    accent: "se sienten",
    tail: "hogar",
    text: "Salas, comedores, alcobas y decoración elegidos pieza por pieza. Míralos en nuestro local o cómpralos desde aquí, con envío a tu casa.",
  },
  {
    lead: "La sala que",
    accent: "siempre",
    tail: "soñaste",
    text: "Diseños que no vas a ver en todas partes, listos para llegar a tu casa. Elige hoy y estrénala muy pronto.",
  },
  {
    lead: "Diseño que",
    accent: "enamora",
    tail: "al instante",
    text: "Piezas elegidas con detalle, en unidades contadas. Si una te enamora, apártala hoy antes de que se vaya.",
  },
  {
    lead: "Tu hogar",
    accent: "a un clic",
    tail: "de distancia",
    text: "Compra en minutos, paga seguro con PSE, Nequi o tarjeta, y recíbelo con entrega e instalación en tu ciudad.",
  },
  {
    lead: "Calidad que",
    accent: "se nota",
    tail: "y se queda",
    text: "Materiales que aguantan el día a día, con asesoría personalizada por WhatsApp antes y después de tu compra.",
  },
];

const INTERVAL = 5000;

/** Titular del banner que va rotando frases de venta. Las frases se apilan en la misma celda para que el alto no salte. */
export default function HeroHeadline() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % PHRASES.length), INTERVAL);
    return () => window.clearInterval(id);
  }, []);

  const first = PHRASES[0];

  return (
    <>
      <h1 className="mt-5 font-serif text-[44px] leading-[1.02] tracking-tight sm:text-6xl lg:text-[76px]">
        <span className="sr-only">
          {first.lead} {first.accent} {first.tail}
        </span>
        <span className="grid" aria-hidden>
          {PHRASES.map((p, i) => {
            const on = i === index;
            return (
              <span
                key={i}
                className={`[grid-area:1/1] transition-opacity duration-500 ${on ? "opacity-100" : "pointer-events-none opacity-0"}`}
              >
                <Line on={on} delay={0}>{p.lead}</Line>
                <Line on={on} delay={90} className="font-brand text-[#e2b877] lg:text-gold">
                  {p.accent}
                </Line>
                <Line on={on} delay={180}>{p.tail}</Line>
              </span>
            );
          })}
        </span>
      </h1>
      <p className="mt-6 grid max-w-md text-[17px] leading-relaxed text-white/90 lg:text-muted">
        {PHRASES.map((p, i) => {
          const on = i === index;
          return (
            <span
              key={i}
              aria-hidden={!on}
              className={`[grid-area:1/1] transition-opacity duration-500 ${on ? "opacity-100 delay-200" : "pointer-events-none opacity-0"}`}
            >
              {p.text}
            </span>
          );
        })}
      </p>
    </>
  );
}

function Line({ on, delay, className = "", children }: { on: boolean; delay: number; className?: string; children: React.ReactNode }) {
  return (
    <span
      key={on ? "on" : "off"}
      className={`block ${on ? "animate-fade-up" : ""} ${className}`}
      style={on ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </span>
  );
}
