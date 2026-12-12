'use client';
/**
 * Shared pieces of the share cards (spec fase 2). Fixed pixel sizes: a card is never responsive,
 * the preview scales it with a CSS transform.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { fromBase64, type Heatmap } from '@werunners/core';
import { BRAND, SITE_HOST } from '@/lib/site';

export const CARD = {
  navyDeep: BRAND.navyDeep,
  navy: BRAND.navy,
  blue: BRAND.blue,
  card: 'rgba(19,48,106,0.86)',
  cardLine: 'rgba(175,192,227,0.18)',
  green: BRAND.neon,
  line: '#C8FF9E',
  barBlue: '#7C9BD6',
  muted: '#AFC0E3',
  offWhite: BRAND.offWhite,
  font: "var(--font-display), 'Space Grotesk', system-ui, sans-serif",
} as const;

export type CardId = 'datos-vertical' | 'datos-horizontal' | 'dorsal-vertical' | 'dorsal-horizontal';
export const CARD_SIZE: Record<CardId, { w: number; h: number }> = {
  'datos-vertical': { w: 1080, h: 1920 },
  'datos-horizontal': { w: 1200, h: 675 },
  'dorsal-vertical': { w: 1080, h: 1920 },
  'dorsal-horizontal': { w: 1200, h: 675 },
};

/** Card root: exact size, brand font, `data-card` marks it for export. */
export function CardRoot({ id, bg, children }: { id: CardId; bg: string; children: ReactNode }) {
  const { w, h } = CARD_SIZE[id];
  return (
    <div data-card={id} style={{ width: w, height: h, position: 'relative', overflow: 'hidden', background: bg, color: CARD.offWhite, fontFamily: CARD.font }}>
      {children}
    </div>
  );
}

/** Translucent stat box with the green bar on the left. */
export function Panel({ radius, bar, padding, height, children, style }: {
  radius: number; bar: number; padding: string; height?: number; children: ReactNode; style?: CSSProperties;
}) {
  return (
    <div style={{ position: 'relative', background: CARD.card, border: `1px solid ${CARD.cardLine}`, borderRadius: radius, overflow: 'hidden', boxSizing: 'border-box', padding, height, ...style }}>
      <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: bar, background: CARD.green }} />
      {children}
    </div>
  );
}

export function Title({ before, after, size, style }: { before: string; after: string; size: number; style?: CSSProperties }) {
  return (
    <div style={{ fontSize: size, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.02em', ...style }}>
      {before}<span style={{ color: CARD.green }}>2026</span>{after}
    </div>
  );
}

/** Monthly bars as in the mockups: 12 slots, bar = 62% of a slot, the best month in green with its value on top. */
export function MonthBars({ values, texts, best, labels, W, H, bottom, top, labelSize, valueSize }: {
  values: number[]; texts: string[]; best: number | null; labels: readonly string[]; W: number; H: number;
  /** Space under the baseline for month labels. */ bottom: number;
  /** Space over the tallest bar for its value. */ top: number;
  labelSize: number; valueSize: number;
}) {
  const max = Math.max(...values, 1);
  const slot = W / 12;
  const bw = slot * 0.62;
  const base = H - bottom;
  const span = base - top;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: W, height: H, display: 'block' }} aria-hidden>
      {values.map((v, i) => {
        const h = v > 0 ? Math.max(4, (v / max) * span) : 0;
        const cx = slot * i + slot / 2;
        const isBest = i === best;
        return (
          <g key={i}>
            {h > 0 && <rect x={cx - bw / 2} y={base - h} width={bw} height={h} rx={5} fill={isBest ? CARD.green : CARD.barBlue} />}
            {isBest && (
              <text x={cx} y={base - h - 5} fontSize={valueSize} fill={CARD.green} textAnchor="middle" fontWeight={700} fontFamily={CARD.font}>{texts[i]}</text>
            )}
            <text x={cx} y={H - Math.round(bottom * 0.13)} fontSize={labelSize} fill={CARD.muted} textAnchor="middle" fontWeight={400} fontFamily={CARD.font}>{labels[i]}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Logo({ width, navy = false }: { width: number; navy?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={navy ? '/brand/werunners-logo-navy.svg' : '/brand/werunners-logo-white.svg'} alt="We Runners" width={width} height={Math.round(width * 0.67)} style={{ display: 'block', flexShrink: 0 }} />;
}

export function StravaMark({ width }: { width: number }) {
  // Official asset, never recolored or stretched (Strava brand guidelines).
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/strava/api_logo_pwrdBy_strava_stack_white.svg" alt="Powered by Strava" width={width} height={Math.round((width * 60) / 176)} style={{ display: 'block', flexShrink: 0 }} />;
}

export function Footer({ text, logo, gap, small, big, strava, style }: {
  text: string; logo: number; gap: number; small: number; big: number; strava: number; style?: CSSProperties;
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', ...style }}>
      <span style={{ display: 'flex', alignItems: 'center', gap }}>
        <Logo width={logo} />
        <span style={{ display: 'flex', flexDirection: 'column', fontSize: small, lineHeight: 1.25 }}>
          <span>{text}</span>
          <span style={{ fontWeight: 700, fontSize: big, lineHeight: 1.1 }}>{SITE_HOST}</span>
        </span>
      </span>
      <StravaMark width={strava} />
    </div>
  );
}

/**
 * Shrinks `children`'s font (down to 60%) until the row fits its width (spec §5: 4–5 digit totals).
 * Measures after the web font is ready, so the first export already has the final size.
 */
export function FitRow({ base, children, numberStyle, after, gap, style }: {
  base: number; children: string; numberStyle: CSSProperties; after?: ReactNode; gap?: number; style?: CSSProperties;
}) {
  const row = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState(base);
  useEffect(() => {
    let alive = true;
    const fit = () => {
      const el = row.current, n = num.current;
      if (!el || !n || !alive) return;
      // offsetWidth/scrollWidth are layout pixels, so the preview's CSS scale does not affect them.
      const prev = n.style.fontSize;
      n.style.fontSize = `${base}px`;
      const over = el.scrollWidth - el.clientWidth;
      const w = n.offsetWidth;
      n.style.fontSize = prev;
      setSize(over > 0 ? Math.max(base * 0.6, Math.floor((base * (w - over)) / w)) : base);
    };
    fit();
    document.fonts?.ready.then(fit);
    return () => { alive = false; };
  }, [base, children]);
  return (
    <div ref={row} style={{ display: 'flex', alignItems: 'baseline', gap, whiteSpace: 'nowrap', overflow: 'hidden', ...style }}>
      <span ref={num} style={{ ...numberStyle, fontSize: size }}>{children}</span>
      {after}
    </div>
  );
}

/* ---------- Heatmap background ---------- */

/** Weighted quantile of cell coordinates along one axis. */
function quantile(weights: Float64Array, total: number, q: number): number {
  let acc = 0;
  for (let i = 0; i < weights.length; i++) {
    acc += weights[i]!;
    if (acc >= total * q) return i;
  }
  return weights.length - 1;
}

/**
 * Paints the heatmap grid as a transparent PNG the size of the card: a blurred green glow plus a
 * sharp light-green line layer (spec §5). The weighted median goes to the card center and the
 * 2–98% extent fills ~90% of the short side, so one far-away trip does not shrink the home city.
 */
export function heatmapImage(heatmap: Heatmap, W: number, H: number, glow: number, line: number): string | null {
  const { w, h } = heatmap;
  const cells = fromBase64(heatmap.cells);
  const colW = new Float64Array(w);
  const rowW = new Float64Array(h);
  let total = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = cells[y * w + x] ?? 0;
      if (!v) continue;
      colW[x] = colW[x]! + v;
      rowW[y] = rowW[y]! + v;
      total += v;
    }
  }
  if (!total) return null;
  const mx = quantile(colW, total, 0.5) + 0.5;
  const my = quantile(rowW, total, 0.5) + 0.5;
  const extent = Math.max(
    quantile(colW, total, 0.98) - quantile(colW, total, 0.02) + 1,
    quantile(rowW, total, 0.98) - quantile(rowW, total, 0.02) + 1,
    w / 8,
  );
  const scale = (0.9 * Math.min(W, H)) / extent;

  const paint = (color: [number, number, number]) => {
    const src = document.createElement('canvas');
    src.width = w;
    src.height = h;
    const sctx = src.getContext('2d')!;
    const img = sctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const v = cells[i] ?? 0;
      img.data[i * 4] = color[0];
      img.data[i * 4 + 1] = color[1];
      img.data[i * 4 + 2] = color[2];
      img.data[i * 4 + 3] = v ? 90 + Math.round((v / 255) * 165) : 0;
    }
    sctx.putImageData(img, 0, 0);
    return src;
  };

  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d');
  if (!ctx) return null;
  const dx = W / 2 - mx * scale;
  const dy = H / 2 - my * scale;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha = glow;
  ctx.filter = `blur(${Math.max(4, Math.round(scale * 1.1))}px)`;
  ctx.drawImage(paint([0x63, 0xf8, 0x07]), dx, dy, w * scale, h * scale);
  ctx.globalAlpha = line;
  ctx.filter = 'none';
  ctx.drawImage(paint([0xc8, 0xff, 0x9e]), dx, dy, w * scale, h * scale);
  return out.toDataURL('image/png');
}

export function HeatmapBg({ heatmap, W, H, glow, line }: { heatmap: Heatmap | null; W: number; H: number; glow: number; line: number }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => setSrc(heatmap ? heatmapImage(heatmap, W, H, glow, line) : null), [heatmap, W, H, glow, line]);
  // No GPS data: plain background, no gap and no message (spec §5).
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" aria-hidden width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H }} />;
}
