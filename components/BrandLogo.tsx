/** Logotipo de la fachada: "UNIVERSO DECO ∞" con la línea "Muebles y decoración". Toma el color del texto (currentColor). */
export default function BrandLogo({ className = "", tagline = true, taglineClassName = "" }: { className?: string; tagline?: boolean; taglineClassName?: string }) {
  return (
    <span className={`inline-flex flex-col font-[family-name:var(--font-poppins)] leading-none ${className}`} aria-label="Universo Deco, muebles y decoración">
      <span className="flex items-center gap-[0.45em] whitespace-nowrap text-[1em] font-semibold uppercase tracking-[0.12em]" aria-hidden>
        Universo Deco
        <InfinityMark className="h-[0.95em] w-auto shrink-0" />
      </span>
      {tagline && (
        <span className={`mt-[0.55em] whitespace-nowrap text-[0.42em] font-semibold uppercase tracking-[0.2em] opacity-70 ${taglineClassName}`} aria-hidden>
          Muebles y decoración
        </span>
      )}
    </span>
  );
}

/** Símbolo ∞ del logotipo, solo. */
export function InfinityMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 22" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" className={className} aria-hidden>
      <path d="M24 11c-3.2-4.4-6.4-8-11-8a8 8 0 0 0 0 16c4.6 0 7.8-3.6 11-8Zm0 0c3.2 4.4 6.4 8 11 8a8 8 0 0 0 0-16c-4.6 0-7.8 3.6-11 8Z" />
    </svg>
  );
}
