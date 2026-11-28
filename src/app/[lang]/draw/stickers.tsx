import { useId, type CSSProperties } from "react";

/*
 * Hand-built SVG stickers for the name draw. Each one has a fat paper
 * outline so it reads as a sticker slapped on the page.
 */

type StickerProps = {
  className?: string;
  style?: CSSProperties;
  color?: string;
  accent?: string;
};

const INK = "#0d0d0d";
const PAPER = "#fff8ea";

function Checker({ id, a, b, size = 12 }: { id: string; a: string; b: string; size?: number }) {
  return (
    <pattern id={id} width={size * 2} height={size * 2} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width={size * 2} height={size * 2} fill={a} />
      <rect width={size} height={size} fill={b} />
      <rect x={size} y={size} width={size} height={size} fill={b} />
    </pattern>
  );
}

function Stripes({ id, a, b, size = 10 }: { id: string; a: string; b: string; size?: number }) {
  return (
    <pattern id={id} width={size * 2} height={size * 2} patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
      <rect width={size * 2} height={size * 2} fill={a} />
      <rect width={size} height={size * 2} fill={b} />
    </pattern>
  );
}

export function GiftSticker({ className, style, color = "#ff2fa8", accent = "#fff200" }: StickerProps) {
  const id = useId().replace(/:/g, "");
  const box = "M22 70 h116 a6 6 0 0 1 6 6 v74 a8 8 0 0 1 -8 8 h-112 a8 8 0 0 1 -8 -8 v-74 a6 6 0 0 1 6 -6 z";
  const lid = "M14 50 h132 a6 6 0 0 1 6 6 v14 h-144 v-14 a6 6 0 0 1 6 -6 z";
  const bow =
    "M80 50 C 60 20, 30 22, 40 44 C 46 54, 66 52, 80 50 Z M80 50 C 100 20, 130 22, 120 44 C 114 54, 94 52, 80 50 Z";
  return (
    <svg viewBox="0 0 160 170" className={className} style={style} aria-hidden="true">
      <defs>
        <Checker id={`c${id}`} a={color} b={PAPER} />
      </defs>
      <g stroke={PAPER} strokeWidth="14" strokeLinejoin="round" fill={PAPER}>
        <path d={box} />
        <path d={lid} />
        <path d={bow} />
      </g>
      <g stroke={INK} strokeWidth="3.5" strokeLinejoin="round">
        <path d={box} fill={`url(#c${id})`} />
        <path d={lid} fill={color} />
        <rect x="70" y="50" width="20" height="108" fill={accent} />
        <path d={bow} fill={accent} />
        <circle cx="80" cy="50" r="8" fill={accent} />
      </g>
    </svg>
  );
}

export function Snowflake({ className, style, color = "#39c6ff" }: StickerProps) {
  const arms = [0, 60, 120, 180, 240, 300];
  const arm = "M50 50 L50 10 M50 24 L40 15 M50 24 L60 15";
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true">
      {[
        { c: PAPER, w: 20 },
        { c: INK, w: 13 },
        { c: color, w: 7 },
      ].map((layer) => (
        <g key={layer.c} stroke={layer.c} strokeWidth={layer.w} strokeLinecap="round" fill="none">
          {arms.map((a) => (
            <path key={a} d={arm} transform={`rotate(${a} 50 50)`} />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** Scalloped round badge with text, like a sale sticker. */
export function Badge({
  className,
  style,
  color = "#34d34a",
  lines,
  textColor = INK,
}: StickerProps & { lines: string[]; textColor?: string }) {
  const bumps = 16;
  const pts: string[] = [];
  for (let i = 0; i < bumps; i++) {
    const a0 = (i / bumps) * Math.PI * 2;
    const a1 = ((i + 0.5) / bumps) * Math.PI * 2;
    const a2 = ((i + 1) / bumps) * Math.PI * 2;
    const p = (a: number, r: number) => `${(60 + Math.cos(a) * r).toFixed(2)} ${(60 + Math.sin(a) * r).toFixed(2)}`;
    if (i === 0) pts.push(`M${p(a0, 50)}`);
    pts.push(`Q${p(a1, 60)} ${p(a2, 50)}`);
  }
  const d = `${pts.join(" ")}Z`;
  const size = lines.length > 2 ? 15 : 18;
  return (
    <svg viewBox="-6 -6 132 132" className={className} style={style} aria-hidden="true">
      <path d={d} fill={PAPER} stroke={PAPER} strokeWidth="12" strokeLinejoin="round" />
      <path d={d} fill={color} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <text
        x="60"
        y={60 - ((lines.length - 1) * size * 0.95) / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fill={textColor}
        style={{ fontFamily: "var(--font-nunito)", fontWeight: 900, fontSize: size, letterSpacing: "-0.03em" }}
      >
        {lines.map((line, i) => (
          <tspan key={i} x="60" dy={i === 0 ? 0 : size * 0.95}>
            {line}
          </tspan>
        ))}
      </text>
    </svg>
  );
}

/** Luggage-style gift tag on a string. */
export function Tag({ className, style, color = "#fff200", text = "to: ?" }: StickerProps & { text?: string }) {
  const id = useId().replace(/:/g, "");
  const tag = "M40 20 h104 a10 10 0 0 1 10 10 v52 a10 10 0 0 1 -10 10 h-104 l-28 -36 z";
  return (
    <svg viewBox="0 0 170 110" className={className} style={style} aria-hidden="true">
      <defs>
        <Stripes id={`s${id}`} a={color} b={PAPER} size={6} />
      </defs>
      <path d="M2 56 C 10 30, 0 10, 14 2" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d={tag} fill={PAPER} stroke={PAPER} strokeWidth="14" strokeLinejoin="round" />
      <path d={tag} fill={color} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M134 20 h10 a10 10 0 0 1 10 10 v52 a10 10 0 0 1 -10 10 h-10 z" fill={`url(#s${id})`} stroke={INK} strokeWidth="3.5" />
      <circle cx="34" cy="56" r="6" fill={PAPER} stroke={INK} strokeWidth="3.5" />
      <text
        x="84"
        y="57"
        textAnchor="middle"
        dominantBaseline="central"
        fill={INK}
        style={{ fontFamily: "var(--font-space-mono)", fontWeight: 700, fontSize: 17 }}
      >
        {text}
      </text>
    </svg>
  );
}

export function Squiggle({ className, style, color = INK }: StickerProps) {
  return (
    <svg viewBox="0 0 200 30" className={className} style={style} aria-hidden="true" preserveAspectRatio="none">
      <path
        d="M4 15 C 20 0, 30 30, 46 15 S 72 0, 88 15 S 114 30, 130 15 S 156 0, 172 15 S 190 28, 196 15"
        stroke={color}
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}
