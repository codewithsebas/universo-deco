// Marcas de los medios de pago aceptados (versiones vectoriales simplificadas).
// Reemplazables por los archivos oficiales que entregue cada marca o la pasarela.

type LogoProps = { className?: string };

export function VisaLogo({ className = "h-5" }: LogoProps) {
  return (
    <svg viewBox="0 0 64 20" className={className} role="img" aria-label="Visa">
      <text x="32" y="16.5" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="19" fill="#1a1f71" letterSpacing="-0.5">
        VISA
      </text>
    </svg>
  );
}

export function MastercardLogo({ className = "h-6" }: LogoProps) {
  return (
    <svg viewBox="0 0 40 24" className={className} role="img" aria-label="Mastercard">
      <circle cx="15" cy="12" r="10" fill="#eb001b" />
      <circle cx="25" cy="12" r="10" fill="#f79e1b" />
      <path d="M20 4a10 10 0 0 1 0 16 10 10 0 0 1 0-16Z" fill="#ff5f00" />
    </svg>
  );
}

export function AmexLogo({ className = "h-6" }: LogoProps) {
  return (
    <svg viewBox="0 0 40 24" className={className} role="img" aria-label="American Express">
      <rect width="40" height="24" rx="4" fill="#2e77bc" />
      <text x="20" y="15.5" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="8.5" fill="#fff" letterSpacing="0.3">
        AMEX
      </text>
    </svg>
  );
}

export function PseLogo({ className = "h-6" }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} role="img" aria-label="PSE">
      <circle cx="12" cy="12" r="11.5" fill="#0a4a92" />
      <circle cx="12" cy="12" r="9.2" fill="none" stroke="#fff" strokeWidth="0.8" />
      <text x="12" y="14.6" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="7.2" fill="#fff">
        pse
      </text>
    </svg>
  );
}

export function NequiLogo({ className = "h-5" }: LogoProps) {
  return (
    <svg viewBox="0 0 64 20" className={className} role="img" aria-label="Nequi">
      <rect x="1" y="3" width="4" height="4" rx="0.6" fill="#e5007e" />
      <text x="36" y="15.5" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="15" fill="#200020" letterSpacing="-0.3">
        Nequi
      </text>
    </svg>
  );
}

export function DaviplataLogo({ className = "h-5" }: LogoProps) {
  return (
    <svg viewBox="0 0 84 20" className={className} role="img" aria-label="Daviplata">
      <path d="M3 4h5.5a6 6 0 0 1 0 12H3z" fill="#e30613" />
      <text x="48" y="15" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="13" fill="#e30613" letterSpacing="-0.2">
        Daviplata
      </text>
    </svg>
  );
}

export function BancolombiaLogo({ className = "h-5" }: LogoProps) {
  return (
    <svg viewBox="0 0 92 20" className={className} role="img" aria-label="Bancolombia">
      <rect x="1" y="4" width="3" height="12" rx="0.5" fill="#fdda24" />
      <rect x="5.5" y="4" width="3" height="12" rx="0.5" fill="#2c2a29" />
      <rect x="10" y="4" width="3" height="12" rx="0.5" fill="#fdda24" />
      <text x="53" y="15" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="12.5" fill="#2c2a29" letterSpacing="-0.2">
        Bancolombia
      </text>
    </svg>
  );
}

export function WompiLogo({ className = "h-5" }: LogoProps) {
  return (
    <svg viewBox="0 0 64 20" className={className} role="img" aria-label="Wompi">
      <text x="32" y="15.5" textAnchor="middle" fontFamily="Arial Rounded MT Bold, Arial, sans-serif" fontWeight="800" fontSize="16" fill="#2c2a29" letterSpacing="-0.4">
        wompi
      </text>
      <circle cx="58" cy="5" r="2.2" fill="#b0f2ae" />
    </svg>
  );
}

const LOGOS = {
  visa: VisaLogo,
  mastercard: MastercardLogo,
  amex: AmexLogo,
  pse: PseLogo,
  nequi: NequiLogo,
  daviplata: DaviplataLogo,
  bancolombia: BancolombiaLogo,
  wompi: WompiLogo,
} as const;
export type LogoKey = keyof typeof LOGOS;

/** Logos de los medios que procesa cada método configurado. */
export const METHOD_LOGOS: Record<"wompi" | "transferencia" | "efectivo_local", LogoKey[]> = {
  wompi: ["visa", "mastercard", "amex", "pse", "nequi", "daviplata", "bancolombia"],
  transferencia: ["bancolombia", "nequi", "daviplata"],
  efectivo_local: ["visa", "mastercard"],
};

export function PaymentLogo({ name, className }: { name: LogoKey; className?: string }) {
  const Logo = LOGOS[name];
  return <Logo className={className} />;
}

/** Fila de logos en "chips" claros, para footer, carrito y ficha de producto. */
export function PaymentLogoRow({ names, size = "md", className = "" }: { names: LogoKey[]; size?: "sm" | "md"; className?: string }) {
  const chip = size === "sm" ? "h-7 px-2" : "h-9 px-2.5";
  const logo = size === "sm" ? "h-3.5 w-auto" : "h-[18px] w-auto";
  return (
    <ul className={`flex flex-wrap items-center gap-1.5 ${className}`} aria-label="Medios de pago aceptados">
      {names.map((n) => (
        <li key={n} className={`grid place-items-center rounded-lg border border-line bg-paper ${chip} transition hover:-translate-y-0.5 hover:shadow-sm`}>
          <PaymentLogo name={n} className={logo} />
        </li>
      ))}
    </ul>
  );
}
