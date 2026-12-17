"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowIcon } from "@/components/Icons";

export type HeroSlide = {
  image: string;
  alt: string;
  label: string;
  name: string;
  price?: string;
  href: string;
};

const DURATION = 6000;

/** Imagen del banner: va pasando por varios productos con una línea de tiempo abajo. Se pausa al pasar el mouse. */
export default function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [autoplay, setAutoplay] = useState(true);

  // Con "reducir movimiento" no avanza solo: se cambia con la línea de tiempo.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setAutoplay(!mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const count = slides.length;
  const next = () => setIndex((i) => (i + 1) % count);
  const current = slides[index];

  return (
    <div
      className="absolute inset-0 overflow-hidden lg:rounded-xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carrusel"
      aria-label="Productos destacados"
    >
      {slides.map((s, i) => (
        <Image
          key={s.href + i}
          src={s.image}
          alt={s.alt}
          fill
          loading={i === 0 ? "eager" : "lazy"}
          fetchPriority={i === 0 ? "high" : "auto"}
          sizes="(min-width:1024px) 55vw, 100vw"
          aria-hidden={i !== index}
          className={`object-cover transition-[opacity,transform] duration-[1200ms] ease-out ${
            i === index ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"
          }`}
        />
      ))}

      {/* En móvil la foto va de fondo detrás del titular: la oscurecemos para que el texto se lea */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/65 via-black/50 to-black/70 lg:hidden" />

      {/* Sombra suave abajo para que la línea de tiempo se lea sobre cualquier foto */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/45 to-transparent" />

      {/* Línea de tiempo */}
      {count > 1 && (
        <div className="absolute inset-x-6 bottom-4 flex gap-1.5" role="tablist" aria-label="Elegir producto">
          {slides.map((s, i) => (
            <button
              key={s.href + i}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`${i + 1} de ${count}: ${s.name}`}
              onClick={() => setIndex(i)}
              className="group relative h-5 flex-1 cursor-pointer"
            >
              <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-white/35 transition-colors group-hover:bg-white/55">
                <span
                  key={i === index ? `on-${index}` : `off-${i}`}
                  onAnimationEnd={i === index && autoplay ? next : undefined}
                  className="absolute inset-0 origin-left rounded-full bg-white"
                  style={
                    i < index
                      ? { transform: "scaleX(1)" }
                      : i === index
                        ? autoplay
                          ? {
                              animation: `hero-progress ${DURATION}ms linear both`,
                              animationPlayState: paused ? "paused" : "running",
                            }
                          : { transform: "scaleX(1)" }
                        : { transform: "scaleX(0)" }
                  }
                />
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Tarjeta del producto actual */}
      <div
        key={index}
        className="animate-fade-up absolute bottom-12 left-6 hidden max-w-[260px] lg:block rounded-2xl bg-paper/95 p-4 shadow-lg backdrop-blur"
        aria-live="polite"
      >
        <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">{current.label}</div>
        <div className="mt-1 font-serif text-lg leading-tight">{current.name}</div>
        {current.price && <div className="mt-1 text-sm font-semibold tabular-nums">{current.price}</div>}
        <Link href={current.href} className="mt-2 inline-flex items-center gap-1 text-sm text-ink/80 hover:text-gold">
          Ver producto <ArrowIcon className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}
