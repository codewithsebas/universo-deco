// Dibuja un código de barras EAN-13 real (escaneable) en SVG.

const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const G = ["0100111", "0110011", "0011011", "0100001", "0011101", "0111001", "0000101", "0010001", "0001001", "0010111"];
const R = ["1110010", "1100110", "1101100", "1000010", "1011100", "1001110", "1010000", "1000100", "1001000", "1110100"];
const PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

function encode(code: string) {
  const d = code.split("").map(Number);
  const parity = PARITY[d[0]];
  let bits = "101";
  for (let i = 1; i <= 6; i++) bits += (parity[i - 1] === "L" ? L : G)[d[i]];
  bits += "01010";
  for (let i = 7; i <= 12; i++) bits += R[d[i]];
  bits += "101";
  return bits;
}

export default function Barcode({
  value,
  height = 56,
  className,
}: {
  value: string;
  height?: number;
  className?: string;
}) {
  if (!/^\d{13}$/.test(value)) return null;
  const bits = encode(value);
  const quiet = 9;
  const width = bits.length + quiet * 2;
  const guard = new Set([0, 1, 2, 45, 46, 47, 48, 49, 92, 93, 94]);
  const textH = 10;

  return (
    <svg
      viewBox={`0 0 ${width} ${height + textH}`}
      className={className}
      role="img"
      aria-label={`Código de barras ${value}`}
      shapeRendering="crispEdges"
    >
      <rect width={width} height={height + textH} fill="#fff" />
      {bits.split("").map((b, i) =>
        b === "1" ? (
          <rect key={i} x={quiet + i} y={0} width={1} height={guard.has(i) ? height + 5 : height} fill="#1c1916" />
        ) : null,
      )}
      <g fontFamily="ui-monospace, monospace" fontSize={8} fill="#1c1916">
        <text x={2} y={height + 9}>{value[0]}</text>
        <text x={quiet + 24} y={height + 9} textAnchor="middle" letterSpacing={1.4}>{value.slice(1, 7)}</text>
        <text x={quiet + 71} y={height + 9} textAnchor="middle" letterSpacing={1.4}>{value.slice(7)}</text>
      </g>
    </svg>
  );
}
