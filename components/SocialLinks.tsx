// Íconos de redes sociales (trazos simples, heredan el color del texto).
type P = { className?: string };

export const InstagramIcon = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
  </svg>
);

export const FacebookIcon = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <path d="M14.5 8H17V4.5h-2.5A4 4 0 0 0 10.5 8.5V11H8v3.5h2.5V21H14v-6.5h2.6l.4-3.5h-3V9a1 1 0 0 1 1-1Z" />
  </svg>
);

export default function SocialLinks({ instagram, facebook, className = "", variant = "light" }: { instagram: string; facebook: string; className?: string; variant?: "light" | "dark" }) {
  const links = [
    instagram && { href: instagram, label: "Instagram de Universo Deco", Icon: InstagramIcon },
    facebook && { href: facebook, label: "Facebook de Universo Deco", Icon: FacebookIcon },
  ].filter((l): l is { href: string; label: string; Icon: typeof InstagramIcon } => Boolean(l));
  if (!links.length) return null;
  const tone =
    variant === "dark"
      ? "border-white/20 text-white/80 hover:border-gold-soft hover:text-gold-soft"
      : "border-line bg-paper text-ink/70 hover:border-gold hover:bg-gold hover:text-white";
  return (
    <ul className={`flex items-center gap-2 ${className}`}>
      {links.map(({ href, label, Icon }) => (
        <li key={href}>
          <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className={`press grid size-10 place-items-center rounded-full border transition hover:-translate-y-0.5 ${tone}`}>
            <Icon />
          </a>
        </li>
      ))}
    </ul>
  );
}
