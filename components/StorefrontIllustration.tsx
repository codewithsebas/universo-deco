/**
 * Fachada del local de Universo Deco (Calle 2 # 7-02) dibujada en SVG:
 * muro gris pizarra con el letrero en blanco, dos vitrinas con el interior iluminado,
 * la puerta abierta con la sala de exhibición y el andén de baldosa roja.
 */
export default function StorefrontIllustration({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 1440 560" className={className} role="img" aria-labelledby="storefront-title" preserveAspectRatio="xMidYMax meet">
      <title id="storefront-title">Fachada del local de Universo Deco, muebles y decoración, en la Calle 2 # 7-02</title>
      <defs>
        <linearGradient id="sf-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d1d20" />
          <stop offset="1" stopColor="#111113" />
        </linearGradient>
        <linearGradient id="sf-warm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbf1dc" />
          <stop offset="0.55" stopColor="#f3dcae" />
          <stop offset="1" stopColor="#e7c58a" />
        </linearGradient>
        <linearGradient id="sf-room" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdf8ef" />
          <stop offset="1" stopColor="#efe4d1" />
        </linearGradient>
        <linearGradient id="sf-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#efe9df" />
          <stop offset="1" stopColor="#ddd3c4" />
        </linearGradient>
        <linearGradient id="sf-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="0.35" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.6" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sf-neighbor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9d3c9" />
          <stop offset="1" stopColor="#c9c1b4" />
        </linearGradient>
        <radialGradient id="sf-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd27a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
        <pattern id="sf-tiles" width="56" height="28" patternUnits="userSpaceOnUse">
          <rect width="56" height="28" fill="#b65743" />
          <path d="M0 .5H56M.5 0V28M28 14H56M0 14H28" stroke="#9e4636" strokeWidth="1.5" fill="none" opacity="0.55" />
        </pattern>
        <filter id="sf-sign-glow" x="-10%" y="-40%" width="120%" height="180%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
          <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 0.9 0 0 0  0 0 0.7 0 0  0 0 0 0.55 0" result="warm" />
          <feMerge>
            <feMergeNode in="warm" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="sf-spill" cx="0.5" cy="0" r="0.6">
          <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
        </radialGradient>
        <clipPath id="sf-win1">
          <rect x="176" y="216" width="364" height="226" />
        </clipPath>
        <clipPath id="sf-win2">
          <rect x="620" y="216" width="314" height="222" />
        </clipPath>
        <clipPath id="sf-door">
          <rect x="986" y="226" width="318" height="262" />
        </clipPath>
      </defs>

      {/* Vecinos */}
      <path d="M0 96 L46 70 L46 488 L0 488 Z" fill="#b7493c" opacity="0.85" />
      <path d="M1250 30 H1440 V488 H1250 Z" fill="url(#sf-neighbor)" />
      <path d="M1250 30 H1440" stroke="#b9b1a4" strokeWidth="6" />
      <g stroke="#b3ab9d" strokeWidth="2" opacity="0.55" fill="none">
        <path d="M1290 80 q30 18 10 50 M1380 120 q-24 30 6 60 M1330 300 q20 24 -6 52 M1400 380 q-18 18 4 40" />
      </g>
      <path d="M1180 34 C1250 58 1320 40 1440 72" stroke="#3b3b3b" strokeWidth="1.4" fill="none" opacity="0.5" />

      {/* Muro de la fachada */}
      <path d="M40 88 L1352 102 L1352 488 L40 488 Z" fill="url(#sf-wall)" />
      {/* Cornisa */}
      <path d="M28 70 L1364 86 L1364 104 L28 90 Z" fill="#0b0b0c" />
      <path d="M28 90 L1364 104" stroke="#2c2c30" strokeWidth="2" />
      {/* Letrero */}
      <g fill="#f6f3ec" filter="url(#sf-sign-glow)">
        <text x="74" y="170" fontFamily="var(--font-poppins), Poppins, sans-serif" fontWeight="600" fontSize="78" letterSpacing="10" textLength="680" lengthAdjust="spacingAndGlyphs">
          UNIVERSO DECO
        </text>
        <g transform="translate(792 118) scale(2.55)" fill="none" stroke="#f6f3ec" strokeWidth="3.2" strokeLinecap="round">
          <path d="M24 11c-3.2-4.4-6.4-8-11-8a8 8 0 0 0 0 16c4.6 0 7.8-3.6 11-8Zm0 0c3.2 4.4 6.4 8 11 8a8 8 0 0 0 0-16c-4.6 0-7.8 3.6-11 8Z" />
        </g>
        <text x="984" y="160" fontFamily="var(--font-poppins), Poppins, sans-serif" fontWeight="600" fontSize="25" letterSpacing="3" textLength="340" lengthAdjust="spacingAndGlyphs">
          MUEBLES Y DECORACIÓN
        </text>
        <text x="996" y="212" fontFamily="var(--font-poppins), Poppins, sans-serif" fontWeight="500" fontSize="17" letterSpacing="1" opacity="0.9">
          Calle 2 # 7-02
        </text>
      </g>

      {/* ---------- Vitrina 1 ---------- */}
      <g clipPath="url(#sf-win1)">
        <rect x="176" y="216" width="364" height="226" fill="url(#sf-warm)" />
        <rect x="176" y="216" width="364" height="30" fill="#fff7e8" />
        {/* lámpara de techo */}
        <circle cx="330" cy="228" r="46" fill="url(#sf-glow)" className="sf-glow" />
        <ellipse cx="330" cy="226" rx="40" ry="7" fill="#fff" opacity="0.95" />
        <ellipse cx="330" cy="232" rx="30" ry="5" fill="#f6dc9c" />
        {/* cuadros */}
        <rect x="236" y="262" width="62" height="62" fill="#eaf1f4" stroke="#c9a46a" strokeWidth="3" />
        <path d="M244 270 l46 46 M290 270 l-46 46 M267 262 v62 M236 293 h62" stroke="#7fb0c4" strokeWidth="3" />
        <rect x="322" y="276" width="40" height="52" fill="#f6efe2" stroke="#c9a46a" strokeWidth="3" />
        <rect x="448" y="262" width="44" height="66" fill="#f2ebdf" stroke="#d9c39b" strokeWidth="3" />
        <path d="M456 316 l8 -26 l8 14 l8 -20 l6 32" stroke="#b9823a" strokeWidth="2" fill="none" />
        {/* espejo dorado */}
        <circle cx="400" cy="252" r="16" fill="none" stroke="#c99a45" strokeWidth="4" />
        {/* planta */}
        <path d="M368 352 q-20 -30 -38 -24 q16 6 26 26 M368 352 q6 -36 30 -40 q-14 14 -22 40 M368 352 q24 -18 40 -8 q-18 2 -34 12" fill="#3f8a6a" />
        {/* sofá blanco */}
        <rect x="190" y="360" width="190" height="56" rx="12" fill="#f4f1ec" />
        <rect x="200" y="342" width="70" height="30" rx="10" fill="#ffffff" />
        <rect x="276" y="342" width="70" height="30" rx="10" fill="#ffffff" />
        <rect x="190" y="400" width="190" height="20" fill="#e3ddd3" />
        {/* puf turquesa y mesa */}
        <ellipse cx="420" cy="420" rx="46" ry="16" fill="#2f6e6a" />
        <rect x="374" y="404" width="92" height="16" fill="#2f6e6a" />
        <ellipse cx="420" cy="404" rx="46" ry="12" fill="#3d8580" />
        <rect x="486" y="380" width="44" height="40" rx="4" fill="#f7f3ea" stroke="#c99a45" strokeWidth="2" />
        <rect x="176" y="420" width="364" height="22" fill="#e9dcc4" />
        {/* franja esmerilada con el logo */}
        <rect x="176" y="378" width="364" height="30" fill="#ffffff" opacity="0.72" />
        <g fill="#6d7484" fontFamily="var(--font-poppins), Poppins, sans-serif" fontWeight="600" fontSize="11" letterSpacing="1">
          <text x="194" y="397">UNIVERSO DECO ∞</text>
          <text x="372" y="397">UNIVERSO DECO ∞</text>
        </g>
        <rect x="176" y="216" width="364" height="226" fill="url(#sf-glass)" />
      </g>
      <rect x="172" y="212" width="372" height="234" fill="none" stroke="#0b0b0c" strokeWidth="8" />
      <rect x="520" y="216" width="8" height="226" fill="#0b0b0c" opacity="0.7" />

      {/* ---------- Vitrina 2 ---------- */}
      <g clipPath="url(#sf-win2)">
        <rect x="620" y="216" width="314" height="222" fill="url(#sf-warm)" />
        <rect x="620" y="216" width="314" height="24" fill="#fff6e4" />
        {/* lámpara de cristal */}
        <circle cx="716" cy="244" r="56" fill="url(#sf-glow)" className="sf-glow" />
        <path d="M684 238 h64 l-8 14 h-48 Z" fill="#f2c96a" />
        <path d="M690 252 q26 14 52 0" stroke="#ffe7a8" strokeWidth="4" fill="none" />
        <circle cx="772" cy="226" r="18" fill="url(#sf-glow)" className="sf-glow" />
        <path d="M772 216 v28 M760 244 h24" stroke="#4b4b4b" strokeWidth="2" />
        {/* cortina de lamas */}
        <g fill="#ffffff" opacity="0.6">
          <rect x="764" y="250" width="10" height="120" />
          <rect x="782" y="250" width="10" height="120" />
          <rect x="800" y="250" width="10" height="120" />
        </g>
        {/* cuadro de paisaje */}
        <rect x="848" y="260" width="40" height="50" fill="#c9974f" stroke="#8b5a2b" strokeWidth="3" />
        {/* planta */}
        <path d="M652 370 q-14 -26 -32 -26 q16 8 24 28 M652 370 q4 -30 26 -36 q-12 14 -18 36" fill="#4a9271" />
        {/* escultura dorada */}
        <path d="M880 380 q-6 -30 6 -46 q10 12 6 46 Z" fill="#d8b46a" />
        {/* sofá */}
        <rect x="690" y="372" width="150" height="40" rx="10" fill="#f6f1e8" />
        <rect x="620" y="412" width="314" height="26" fill="#ead9bb" />
        {/* franja esmerilada */}
        <rect x="620" y="376" width="314" height="28" fill="#ffffff" opacity="0.72" />
        <g fill="#6d7484" fontFamily="var(--font-poppins), Poppins, sans-serif" fontWeight="600" fontSize="11" letterSpacing="1">
          <text x="636" y="394">UNIVERSO DECO ∞</text>
          <text x="790" y="394">UNIVERSO DECO ∞</text>
        </g>
        <rect x="620" y="216" width="314" height="222" fill="url(#sf-glass)" />
      </g>
      <rect x="616" y="212" width="322" height="230" fill="none" stroke="#0b0b0c" strokeWidth="8" />
      <rect x="904" y="216" width="6" height="222" fill="#0b0b0c" opacity="0.7" />
      <g stroke="#0b0b0c" strokeWidth="3" opacity="0.7">
        <path d="M910 270 h24 M910 320 h24 M910 370 h24" />
      </g>

      {/* Sellos de la vitrina y rejilla de ventilación */}
      <circle cx="964" cy="242" r="13" fill="#2b6cb0" />
      <circle cx="964" cy="270" r="12" fill="#3f9c54" />
      <rect x="588" y="452" width="40" height="34" fill="#0e0e10" stroke="#2a2a2e" strokeWidth="2" />
      <path d="M594 460 h28 M594 468 h28 M594 476 h28" stroke="#2a2a2e" strokeWidth="2" />

      {/* ---------- Puerta abierta: sala de exhibición ---------- */}
      <g clipPath="url(#sf-door)">
        <rect x="986" y="226" width="318" height="262" fill="url(#sf-room)" />
        {/* luces del techo */}
        <rect x="986" y="226" width="318" height="20" fill="#f4efe6" />
        <circle cx="1060" cy="250" r="8" fill="#fff6dc" />
        <circle cx="1100" cy="256" r="6" fill="#fff6dc" />
        <circle cx="1170" cy="290" r="40" fill="url(#sf-glow)" className="sf-glow" />
        <path d="M1150 282 h40 l-6 14 h-28 Z" fill="#e9c062" />
        {/* estantería con decoración dorada */}
        <rect x="996" y="262" width="80" height="196" fill="#e7d3b0" />
        <g fill="#c6a36a">
          <rect x="996" y="300" width="80" height="4" />
          <rect x="996" y="346" width="80" height="4" />
          <rect x="996" y="392" width="80" height="4" />
        </g>
        <circle cx="1016" cy="288" r="8" fill="#d2a54f" />
        <rect x="1036" y="280" width="12" height="20" fill="#f4f0e8" stroke="#c99a45" strokeWidth="2" />
        <circle cx="1060" cy="332" r="10" fill="#d2a54f" />
        <rect x="1006" y="370" width="18" height="22" fill="#cfa25a" />
        <rect x="1030" y="410" width="34" height="40" fill="#5b4a3b" />
        {/* espejos redondos */}
        <g fill="none" stroke="#c99a45" strokeWidth="3">
          <circle cx="1102" cy="322" r="10" />
          <circle cx="1108" cy="350" r="12" />
          <circle cx="1098" cy="380" r="9" />
        </g>
        {/* cuadro grande */}
        <rect x="1190" y="270" width="88" height="114" fill="#9a5c27" stroke="#3b3029" strokeWidth="6" />
        <path d="M1198 278 h72 v98 h-72 Z" fill="#c98a3e" />
        <path d="M1204 300 q30 20 60 -6 M1210 340 q24 -12 50 8" stroke="#e6b25d" strokeWidth="4" fill="none" opacity="0.7" />
        {/* sillón gris */}
        <path d="M1140 444 q0 -50 40 -52 h36 q40 2 40 52 Z" fill="#bfc3c7" />
        <rect x="1134" y="436" width="130" height="30" rx="10" fill="#cfd3d6" />
        <rect x="1164" y="416" width="28" height="22" rx="6" fill="#eef0f1" />
        <rect x="1202" y="416" width="28" height="22" rx="6" fill="#eef0f1" />
        <path d="M1146 466 v14 M1252 466 v14" stroke="#b9823a" strokeWidth="3" />
        {/* piso de baldosa */}
        <path d="M986 460 H1304 V488 H986 Z" fill="url(#sf-floor)" />
        <path d="M986 470 H1304 M1050 460 l-14 28 M1130 460 l-6 28 M1210 460 l6 28 M1280 460 l14 28" stroke="#cfc4b2" strokeWidth="1.5" />
        {/* cartel en la pared */}
        <circle cx="1268" cy="244" r="14" fill="#8a5b3a" />
      </g>
      <rect x="982" y="222" width="326" height="268" fill="none" stroke="#0b0b0c" strokeWidth="8" />
      {/* hoja de la puerta, abierta hacia la derecha */}
      <path d="M1306 222 L1352 214 L1352 488 L1306 490 Z" fill="#0e0e10" />
      <path d="M1316 240 L1344 236 L1344 300 L1316 302 Z" fill="#1c1c20" />
      <rect x="1338" y="300" width="14" height="120" fill="#f1f3f5" opacity="0.9" />

      {/* Andén de baldosa roja */}
      <rect x="0" y="486" width="1440" height="74" fill="url(#sf-tiles)" />
      <rect x="0" y="486" width="1440" height="6" fill="#8f3f31" opacity="0.6" />
      <rect x="0" y="548" width="1440" height="12" fill="#c8c1b6" />
    </svg>
  );
}
