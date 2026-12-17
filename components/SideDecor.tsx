/**
 * Muebles reales del catálogo "en exhibición" a los lados de la fachada del footer.
 *
 * Derecha: Vitrina Espejada con Luz LED · Poltrona Capitoné Azul Noche · Consola Flores Doradas
 *          con Esfera de Cristal LED · Comedor Blanco y Oro 4 puestos bajo la Lámpara Colgante
 *          Doble Anillo · Juego de Sala Capitoné Blanco.
 * Izquierda: Bifé Espejado Arabesco con Esfera de Cristal LED · Comedor Mármol Gris 6 puestos
 *          bajo la Lámpara de Techo Anillos LED · Sala Esquinera Perla.
 *
 * Comparten la escala de StorefrontIllustration (alto 560, andén desde y=486). Cada lado se
 * dibuja del mueble más cercano a la tienda (x=0) hacia afuera; el izquierdo se refleja.
 */
const G = 486;
const GOLD = "#c99a45";
const GOLD_LIGHT = "#e3bf72";
const WARM = "#ffe7b0";

/* ---------- Iluminación ---------- */

function CrystalSphere({ cx, base, id }: { cx: number; base: number; id: string }) {
  // Esfera de Cristal LED
  return (
    <g>
      <circle cx={cx} cy={base - 30} r="46" fill={`url(#${id})`} className="sf-glow" />
      <rect x={cx - 14} y={base - 8} width="28" height="8" rx="2" fill={GOLD} />
      <circle cx={cx} cy={base - 30} r="24" fill="#fdf6e6" stroke="#e7d7b4" strokeWidth="2" />
      <path d={`M${cx - 24} ${base - 30} h48 M${cx} ${base - 54} v48 M${cx - 17} ${base - 47} l34 34 M${cx + 17} ${base - 47} l-34 34`} stroke="#ecdcb8" strokeWidth="1.5" />
    </g>
  );
}

function ShowroomArch({ x, w }: { x: number; w: number }) {
  // marco dorado de exhibición del que cuelgan las lámparas
  const top = G - 330;
  return (
    <path
      d={`M${x} ${G} V${top + 40} Q${x} ${top} ${x + 40} ${top} H${x + w - 40} Q${x + w} ${top} ${x + w} ${top + 40} V${G}`}
      stroke={GOLD}
      strokeWidth="5"
      fill="none"
      opacity="0.8"
    />
  );
}

function DoubleRingPendant({ cx, id }: { cx: number; id: string }) {
  // Lámpara Colgante Doble Anillo
  const y = G - 200;
  return (
    <g>
      <path d={`M${cx} ${G - 330} V${y - 30}`} stroke="#7a6a52" strokeWidth="2" />
      <circle cx={cx} cy={y} r="70" fill={`url(#${id})`} className="sf-glow" />
      <ellipse cx={cx - 16} cy={y} rx="42" ry="30" fill="none" stroke={WARM} strokeWidth="7" />
      <ellipse cx={cx + 16} cy={y} rx="42" ry="30" fill="none" stroke="#fff6dc" strokeWidth="7" transform={`rotate(-18 ${cx + 16} ${y})`} />
      <ellipse cx={cx - 16} cy={y} rx="42" ry="30" fill="none" stroke={GOLD} strokeWidth="1.5" />
    </g>
  );
}

function TripleRingPendant({ cx, id }: { cx: number; id: string }) {
  // Lámpara de Techo Anillos LED con cristales
  const y = G - 220;
  return (
    <g>
      <path d={`M${cx - 40} ${G - 330} V${y - 4} M${cx + 40} ${G - 330} V${y - 4} M${cx} ${G - 330} V${y - 8}`} stroke="#7a6a52" strokeWidth="1.5" />
      <ellipse cx={cx} cy={y + 30} rx="110" ry="50" fill={`url(#${id})`} className="sf-glow" />
      {[64, 48, 32].map((rx, i) => (
        <g key={rx}>
          <ellipse cx={cx} cy={y + i * 10} rx={rx} ry={rx / 6} fill="none" stroke={WARM} strokeWidth="6" />
          <ellipse cx={cx} cy={y + i * 10} rx={rx} ry={rx / 6} fill="none" stroke={GOLD} strokeWidth="1.5" />
        </g>
      ))}
      <g fill="#fdf6e6">
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${cx - 56 + i * 14} ${y + 8} l3 10 l-3 6 l-3 -6 Z`} />
        ))}
      </g>
    </g>
  );
}

/* ---------- Muebles ---------- */

function MirrorCabinet({ x }: { x: number }) {
  // Vitrina Espejada con Luz LED
  const w = 92;
  const h = 300;
  return (
    <g>
      <rect x={x} y={G - h} width={w} height={h - 10} fill={GOLD} rx="3" />
      <rect x={x + 6} y={G - h + 6} width={w - 12} height={h - 22} fill="#dde6ea" />
      <path d={`M${x + w / 2} ${G - h + 6} V${G - 16}`} stroke={GOLD} strokeWidth="3" />
      {[0.22, 0.44, 0.66, 0.86].map((f) => (
        <g key={f}>
          <rect x={x + 6} y={G - h + h * f} width={w - 12} height="3" fill="#fff6dc" />
          <rect x={x + 6} y={G - h + h * f - 10} width={w - 12} height="10" fill={WARM} opacity="0.35" />
        </g>
      ))}
      <path d={`M${x + 14} ${G - h + 30} l22 -18 M${x + 54} ${G - h + 120} l22 -18`} stroke="#ffffff" strokeWidth="4" opacity="0.8" />
      <rect x={x + 4} y={G - 12} width="10" height="12" fill={GOLD} />
      <rect x={x + w - 14} y={G - 12} width="10" height="12" fill={GOLD} />
    </g>
  );
}

function Armchair({ x, seat, back }: { x: number; seat: string; back: string }) {
  // Poltrona Capitoné (respaldo alto)
  return (
    <g>
      <path d={`M${x + 18} ${G - 60} Q${x + 10} ${G - 200} ${x + 85} ${G - 204} Q${x + 160} ${G - 200} ${x + 152} ${G - 60} Z`} fill={seat} />
      <g fill={back}>
        {[0, 1, 2].map((i) => (
          <circle key={`a${i}`} cx={x + 55 + i * 30} cy={G - 160} r="3" />
        ))}
        {[0, 1].map((i) => (
          <circle key={`b${i}`} cx={x + 70 + i * 30} cy={G - 130} r="3" />
        ))}
        {[0, 1, 2].map((i) => (
          <circle key={`c${i}`} cx={x + 55 + i * 30} cy={G - 100} r="3" />
        ))}
      </g>
      <rect x={x} y={G - 86} width="30" height="58" rx="12" fill={back} />
      <rect x={x + 140} y={G - 86} width="30" height="58" rx="12" fill={back} />
      <rect x={x + 20} y={G - 66} width="130" height="38" rx="10" fill={seat} />
      <path d={`M${x + 14} ${G - 28} l-6 28 M${x + 156} ${G - 28} l6 28`} stroke={GOLD} strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

function FlowerConsole({ x }: { x: number }) {
  // Consola Flores Doradas: metal dorado con flores forjadas y cubierta de mármol
  const w = 150;
  return (
    <g>
      <rect x={x} y={G - 112} width={w} height="12" fill="#f3f0ea" stroke="#ddd6ca" strokeWidth="2" />
      <path d={`M${x + 8} ${G - 100} V${G} M${x + w - 8} ${G - 100} V${G} M${x + 8} ${G - 20} H${x + w - 8}`} stroke={GOLD} strokeWidth="4" fill="none" />
      <g stroke={GOLD} strokeWidth="2.5" fill="none">
        <path d={`M${x + 30} ${G - 20} q4 -36 -6 -60 M${x + 75} ${G - 20} q-4 -40 6 -66 M${x + 118} ${G - 20} q6 -34 -4 -56`} />
      </g>
      <g fill={GOLD_LIGHT}>
        {[
          [x + 24, G - 82],
          [x + 81, G - 88],
          [x + 114, G - 78],
          [x + 50, G - 54],
          [x + 98, G - 50],
        ].map(([cx, cy]) => (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy} r="9" />
            <circle cx={cx} cy={cy} r="3.5" fill="#a87b2f" />
          </g>
        ))}
      </g>
    </g>
  );
}

function DiningWhiteGold({ x }: { x: number }) {
  // Comedor Blanco y Oro 4 puestos: mesa blanca con cristal y sillas con respaldo calado dorado
  const chair = (cx: number, flip: boolean) => (
    <g transform={flip ? `translate(${2 * cx} 0) scale(-1 1)` : undefined}>
      <path d={`M${cx - 20} ${G - 66} V${G - 168} q18 -16 36 0 V${G - 66}`} fill="#faf7f1" stroke={GOLD} strokeWidth="4" />
      <g fill="none" stroke={GOLD} strokeWidth="2.5">
        <circle cx={cx - 2} cy={G - 138} r="10" />
        <circle cx={cx - 2} cy={G - 110} r="8" />
        <path d={`M${cx - 12} ${G - 90} q10 -8 20 0`} />
      </g>
      <rect x={cx - 26} y={G - 72} width="52" height="14" rx="5" fill="#faf7f1" stroke="#e6dccb" strokeWidth="2" />
      <path d={`M${cx - 20} ${G - 58} l-4 58 M${cx + 18} ${G - 58} l4 58`} stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
    </g>
  );
  return (
    <g>
      {chair(x + 30, false)}
      {chair(x + 230, true)}
      <rect x={x + 50} y={G - 108} width="160" height="6" rx="2" fill="#d7eef2" opacity="0.9" />
      <rect x={x + 54} y={G - 102} width="152" height="14" fill="#fbfaf7" stroke="#e6dccb" strokeWidth="2" />
      <path d={`M${x + 66} ${G - 88} V${G} M${x + 194} ${G - 88} V${G}`} stroke="#fbfaf7" strokeWidth="10" />
      <path d={`M${x + 66} ${G - 88} V${G} M${x + 194} ${G - 88} V${G}`} stroke={GOLD} strokeWidth="2" />
    </g>
  );
}

function DiningMarbleGray({ x }: { x: number }) {
  // Comedor Mármol Gris 6 puestos: cubierta efecto mármol y sillas tapizadas gris perla
  const chair = (cx: number, flip: boolean, back = false) => (
    <g transform={flip ? `translate(${2 * cx} 0) scale(-1 1)` : undefined} opacity={back ? 0.75 : 1}>
      <path d={`M${cx - 22} ${G - 70} Q${cx - 26} ${G - 170} ${cx + 6} ${G - 174} Q${cx + 16} ${G - 130} ${cx + 10} ${G - 70} Z`} fill="#c9cdd1" />
      <path d={`M${cx - 14} ${G - 150} q10 -6 18 0 M${cx - 16} ${G - 120} q10 -6 20 0`} stroke="#b4b9be" strokeWidth="2" fill="none" />
      <rect x={cx - 28} y={G - 76} width="56" height="20" rx="8" fill="#b8bdc2" />
      <path d={`M${cx - 22} ${G - 56} l-4 56 M${cx + 20} ${G - 56} l4 56`} stroke="#3b3b3f" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
  return (
    <g>
      {chair(x + 150, false, true)}
      {chair(x + 26, false)}
      {chair(x + 274, true)}
      <rect x={x + 44} y={G - 110} width="212" height="16" rx="3" fill="#e9eaec" stroke="#cfd1d4" strokeWidth="2" />
      <path d={`M${x + 60} ${G - 104} q30 -4 52 4 q24 6 50 -2 M${x + 170} ${G - 100} q30 4 70 -4`} stroke="#b9bcc0" strokeWidth="1.5" fill="none" />
      <path d={`M${x + 120} ${G - 94} h60 l-16 94 h-28 Z`} fill="#3b3b3f" />
    </g>
  );
}

function CapitoneSofaWhite({ x, w }: { x: number; w: number }) {
  // Juego de Sala Capitoné Blanco: sofá curvo, capitoné en diamante y ribete dorado
  return (
    <g>
      <path d={`M${x + 8} ${G - 60} Q${x} ${G - 150} ${x + w / 2} ${G - 156} Q${x + w} ${G - 150} ${x + w - 8} ${G - 60} Z`} fill="#f6f3ee" stroke={GOLD} strokeWidth="3" />
      <g stroke="#ddd5c8" strokeWidth="1.5" fill="none">
        {Array.from({ length: 6 }, (_, i) => (
          <path key={i} d={`M${x + 24 + i * ((w - 48) / 5)} ${G - 140} l16 24 l-16 24 l-16 -24 Z`} />
        ))}
      </g>
      <rect x={x + 6} y={G - 70} width={w - 12} height="44" rx="14" fill="#fbf9f5" stroke={GOLD} strokeWidth="3" />
      <path d={`M${x + w / 2} ${G - 70} V${G - 26}`} stroke="#e6ddd0" strokeWidth="2" />
      <path d={`M${x + 18} ${G - 26} l-4 26 M${x + w - 18} ${G - 26} l4 26`} stroke={GOLD} strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

function ArabesqueBife({ x }: { x: number }) {
  // Bifé Espejado Arabesco: tres puertas con espejos calados
  const w = 176;
  const h = 104;
  return (
    <g>
      <rect x={x} y={G - h - 20} width={w} height={h} rx="4" fill="#e7ebee" stroke={GOLD} strokeWidth="3" />
      {[0, 1, 2].map((i) => {
        const dx = x + 8 + i * ((w - 16) / 3);
        const dw = (w - 16) / 3 - 6;
        return (
          <g key={i}>
            <rect x={dx} y={G - h - 12} width={dw} height={h - 16} fill="#d4dde2" stroke="#bfc9cf" strokeWidth="1.5" />
            <g fill="none" stroke={GOLD} strokeWidth="2">
              <circle cx={dx + dw / 2} cy={G - h + 14} r="11" />
              <circle cx={dx + dw / 2} cy={G - h + 42} r="11" />
              <path d={`M${dx + 6} ${G - h + 28} q${dw / 2 - 6} -12 ${dw - 12} 0`} />
            </g>
          </g>
        );
      })}
      <path d={`M${x + 12} ${G - 20} l-4 20 M${x + w - 12} ${G - 20} l4 20`} stroke={GOLD} strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

function CornerSofaPerla({ x }: { x: number }) {
  // Sala Esquinera Perla: sala en L perla, cojines palo de rosa, mesa de cristal con base dorada
  return (
    <g>
      {/* tramo del fondo de la L */}
      <rect x={x + 120} y={G - 150} width="250" height="84" rx="16" fill="#e2dcd2" />
      <rect x={x + 110} y={G - 84} width="270" height="56" rx="12" fill="#eee9e1" />
      {/* tramo que viene hacia adelante */}
      <rect x={x} y={G - 120} width="130" height="70" rx="16" fill="#e2dcd2" />
      <rect x={x - 6} y={G - 70} width="150" height="46" rx="12" fill="#f3efe8" />
      {/* cojines palo de rosa */}
      <g fill="#c98a9a">
        <rect x={x + 150} y={G - 130} width="50" height="44" rx="10" transform={`rotate(-8 ${x + 175} ${G - 108})`} />
        <rect x={x + 300} y={G - 130} width="50" height="44" rx="10" transform={`rotate(8 ${x + 325} ${G - 108})`} />
        <rect x={x + 20} y={G - 104} width="44" height="38" rx="9" />
      </g>
      <rect x={x + 220} y={G - 128} width="54" height="44" rx="10" fill="#f6f2ec" />
      <path d={`M${x + 10} ${G - 24} l-4 24 M${x + 360} ${G - 28} l4 28`} stroke="#6b4a33" strokeWidth="6" strokeLinecap="round" />
      {/* mesa de centro de cristal con base dorada */}
      <path d={`M${x + 150} ${G - 44} h120`} stroke="#cfe9ef" strokeWidth="6" strokeLinecap="round" opacity="0.9" />
      <path d={`M${x + 176} ${G - 40} q34 30 0 40 h70 q-34 -10 0 -40`} fill="none" stroke={GOLD} strokeWidth="5" />
    </g>
  );
}

export default function SideDecor({ side, className = "" }: { side: "left" | "right"; className?: string }) {
  const glow = `sd-glow-${side}`;
  return (
    <svg
      viewBox="0 0 960 560"
      className={className}
      // lo más cercano a la tienda siempre se ve; lo de afuera se recorta si no hay espacio
      preserveAspectRatio={side === "right" ? "xMinYMax slice" : "xMaxYMax slice"}
      aria-hidden
    >
      <defs>
        <radialGradient id={glow} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd27a" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform={side === "left" ? "translate(960 0) scale(-1 1)" : undefined}>
        {side === "right" ? (
          <>
            <MirrorCabinet x={20} />
            <Armchair x={130} seat="#2f4f6e" back="#243e57" />
            <FlowerConsole x={320} />
            <CrystalSphere cx={395} base={G - 112} id={glow} />
            <ShowroomArch x={496} w={276} />
            <DoubleRingPendant cx={634} id={glow} />
            <DiningWhiteGold x={504} />
            <CapitoneSofaWhite x={792} w={160} />
          </>
        ) : (
          <>
            <ArabesqueBife x={20} />
            <CrystalSphere cx={108} base={G - 124} id={glow} />
            <ShowroomArch x={222} w={324} />
            <TripleRingPendant cx={384} id={glow} />
            <DiningMarbleGray x={234} />
            <CornerSofaPerla x={572} />
          </>
        )}
      </g>
      {/* andén */}
      <rect x="0" y="486" width="960" height="74" fill="#b65743" />
      <g stroke="#9e4636" strokeWidth="1.5" opacity="0.55">
        {Array.from({ length: 18 }, (_, i) => (
          <path key={i} d={`M${i * 56} 486 V548`} />
        ))}
        <path d="M0 514 H960" />
      </g>
      <rect x="0" y="486" width="960" height="6" fill="#8f3f31" opacity="0.6" />
      <rect x="0" y="548" width="960" height="12" fill="#c8c1b6" />
    </svg>
  );
}
