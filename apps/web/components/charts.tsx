'use client';
/**
 * Charts shared by the story cards and the /debug/graficas gallery.
 * Every chart reads the aggregate; labels and units switch with ES/EN.
 * Colors: 2026 = neon (the point), 2025 = light blue (context). Emphasis, not categorical.
 */
import {
  BEST_EFFORT_KEYS, BEST_EFFORT_LABELS, deriveStats, equivalence, fmtDate, fmtDistance, fmtDuration, fmtElevation,
  fmtHour, fmtNumber, fmtPace, METERS_PER_MILE, monthName, weekdayName, type Locale, type RunAggregate, type WrappedStats,
} from '@werunners/core';
import { BRAND } from '@/lib/site';

export const C = {
  bg: BRAND.navyDeep,
  now: BRAND.neon,
  prev: '#7C9BD6',
  text: BRAND.offWhite,
  muted: 'rgba(253,249,249,0.62)',
  grid: 'rgba(253,249,249,0.12)',
  track: 'rgba(253,249,249,0.08)',
};
export const FONT = 'var(--font-display), system-ui, sans-serif';
const MARATHON = { half: 21_097.5, marathon: 42_195, '5k': 5_000, '10k': 10_000 } as const;

export const L = (es: string, en: string) => (locale: Locale) => (locale === 'es' ? es : en);
export const unit = (locale: Locale) => (locale === 'es' ? 'km' : 'mi');
export const toUnit = (m: number, locale: Locale) => (locale === 'es' ? m / 1000 : m / METERS_PER_MILE);
const monthShort = (m: number, locale: Locale) => monthName(m, locale).slice(0, 3);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Round axis step (1, 2, 2.5 or 5 × 10ⁿ) giving about `n` gridlines up to `max`. */
function niceStep(max: number, n = 3): number {
  const raw = max / n;
  const pow = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 2.5, 5, 10].find((m) => m * pow >= raw) ?? 10) * pow;
}

/** Label anchor that keeps text near the edges inside the chart. */
const anchorAt = (x: number, W: number) => (x < 40 ? 'start' : x > W - 40 ? 'end' : 'middle');

export const Legend = ({ items }: { items: { color: string; label: string; dashed?: boolean }[] }) => (
  <div style={{ display: 'flex', gap: 16, fontSize: 12, color: C.muted }}>
    {items.map((i) => (
      <span key={i.label} style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
        <span style={{ width: 14, height: i.dashed ? 0 : 10, borderTop: i.dashed ? `2px dashed ${i.color}` : undefined, background: i.dashed ? undefined : i.color, borderRadius: 2 }} />
        {i.label}
      </span>
    ))}
  </div>
);

/* A · Hero + stat tiles */
export function Hero({ s, locale, compact = false }: { s: WrappedStats; locale: Locale; compact?: boolean }) {
  const tiles: [string, string][] = [
    [L('Actividades', 'Runs')(locale), fmtNumber(s.runs, locale)],
    [L('Días corriendo', 'Days running')(locale), fmtNumber(s.daysRunning, locale)],
    [L('Racha de semanas', 'Week streak')(locale), s.weekStreak ? fmtNumber(s.weekStreak.weeks, locale) : '—'],
    [L('Horas', 'Hours')(locale), fmtNumber(s.movingSeconds / 3600, locale)],
  ];
  const cmp = s.comparison?.meters.change;
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
        <span style={{ fontSize: compact ? 64 : 88, fontWeight: 700, lineHeight: 1, color: C.now, letterSpacing: -2 }}>{fmtNumber(toUnit(s.meters, locale), locale)}</span>
        <span style={{ fontSize: 28, fontWeight: 700 }}>{unit(locale)}</span>
        {cmp != null && (
          <span style={{ fontSize: 15, border: `1px solid ${C.prev}`, color: C.text, padding: '2px 8px' }}>
            {cmp >= 0 ? '▲' : '▼'} {fmtNumber(Math.abs(cmp * 100), locale)}% vs. 2025
          </span>
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 2, marginTop: compact ? 12 : 20 }}>
        {tiles.map(([label, value]) => (
          <div key={label} style={{ background: C.track, padding: compact ? '8px 10px' : '12px 14px' }}>
            <div style={{ fontSize: compact ? 20 : 28, fontWeight: 700 }}>{value}</div>
            <div style={{ fontSize: 12, color: C.muted }}>{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* B · Monthly distance, 2026 bars with 2025 as a thin context bar */
export function MonthlyBars({ s, prev, locale, W = 560, H = 220 }: { s: WrappedStats; prev: number[] | null; locale: Locale; W?: number; H?: number }) {
  const top = 24, bottom = 28, left = 34;
  const now = s.monthlyMeters.map((m) => toUnit(m, locale));
  const before = prev?.map((m) => toUnit(m, locale)) ?? null;
  const step = niceStep(Math.max(...now, ...(before ?? [0]), 1));
  const max = Math.ceil(Math.max(...now, ...(before ?? [0]), 1) / step) * step;
  const slot = (W - left) / 12;
  const y = (v: number) => top + (H - top - bottom) * (1 - v / max);
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, k) => k * step);
  const best = now.indexOf(Math.max(...now));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', fontFamily: FONT }}>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={left} x2={W} y1={y(v)} y2={y(v)} stroke={C.grid} strokeDasharray={v ? '2 4' : undefined} />
          <text x={left - 6} y={y(v) + 4} textAnchor="end" fontSize={10} fill={C.muted}>{fmtNumber(v, locale)}</text>
        </g>
      ))}
      <text x={0} y={10} fontSize={10} fill={C.muted}>{unit(locale)}</text>
      {now.map((v, i) => {
        const x = left + i * slot;
        const p = before?.[i] ?? 0;
        return (
          <g key={i}>
            <title>{`${cap(monthName(i, locale))}: ${fmtNumber(v, locale)} ${unit(locale)}${before ? ` · 2025: ${fmtNumber(p, locale)} ${unit(locale)}` : ''}`}</title>
            <rect x={x} y={top} width={slot - 2} height={H - top - bottom} fill="transparent" />
            {before && p > 0 && <rect x={x + slot * 0.62} y={y(p)} width={slot * 0.18} height={H - bottom - y(p)} rx={2} fill={C.prev} />}
            {v > 0 && <rect x={x + slot * 0.12} y={y(v)} width={slot * 0.48} height={H - bottom - y(v)} rx={4} fill={C.now} />}
            {i === best && v > 0 && (
              <text x={x + slot * 0.36} y={y(v) - 6} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.text}>{fmtNumber(v, locale)}</text>
            )}
            <text x={x + slot * 0.4} y={H - 10} textAnchor="middle" fontSize={11} fill={C.muted}>{monthShort(i, locale)}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* C · Cumulative distance, 2026 vs 2025 ("race against your 2025") */
export function Cumulative({ agg, s, locale, W = 560, H = 240 }: { agg: RunAggregate; s: WrappedStats; locale: Locale; W?: number; H?: number }) {
  const prev = agg.previous;
  const top = 20, bottom = 28, left = 8, right = 92;
  const cum = (xs: number[]) => xs.reduce<number[]>((acc, v) => [...acc, (acc.at(-1) ?? 0) + toUnit(v, locale)], []);
  const lastMonth = agg.lastRun ? Number(agg.lastRun.slice(5, 7)) - 1 : 11;
  const now = cum(s.monthlyMeters).slice(0, lastMonth + 1);
  const before = prev ? cum(prev.monthlyMeters) : null;
  const max = Math.max(...now, ...(before ?? [0]), 1);
  const x = (i: number) => left + ((W - left - right) * (i + 1)) / 12;
  const y = (v: number) => top + (H - top - bottom) * (1 - v / max);
  const path = (vs: number[]) => `M ${left} ${y(0)} ` + vs.map((v, i) => `L ${x(i)} ${y(v)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', fontFamily: FONT }}>
      {[0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1={left} x2={W - right} y1={y(max * f)} y2={y(max * f)} stroke={C.grid} />)}
      {before && <path d={path(before)} fill="none" stroke={C.prev} strokeWidth={2} strokeDasharray="5 4" />}
      <path d={`${path(now)} L ${x(now.length - 1)} ${y(0)} Z`} fill={C.now} opacity={0.12} />
      <path d={path(now)} fill="none" stroke={C.now} strokeWidth={2.5} />
      {now.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r={4} fill={C.now}>
          <title>{`${cap(monthName(i, locale))}: ${fmtNumber(v, locale)} ${unit(locale)}${before ? ` · 2025: ${fmtNumber(before[i] ?? 0, locale)}` : ''}`}</title>
        </circle>
      ))}
      <text x={x(now.length - 1) + 8} y={y(now.at(-1)!) + 4} fontSize={13} fontWeight={700} fill={C.text}>2026 · {fmtNumber(now.at(-1)!, locale)}</text>
      {before && <text x={x(11) + 8} y={y(before[11]!) + 4} fontSize={12} fill={C.muted}>2025 · {fmtNumber(before[11]!, locale)}</text>}
      {[0, 3, 6, 9].map((m) => <text key={m} x={x(m) - (W - left - right) / 24} y={H - 8} fontSize={11} fill={C.muted} textAnchor="middle">{monthShort(m, locale)}</text>)}
    </svg>
  );
}

/* D · 2026 vs 2025, one row per metric with its own scale */
export function VersusRows({ s, locale }: { s: WrappedStats; locale: Locale }) {
  const c = s.comparison;
  if (!c) return <p style={{ color: C.muted }}>{L('Sin actividades en 2025.', 'No runs in 2025.')(locale)}</p>;
  const rows = [
    { label: L('Kilómetros', 'Miles')(locale), now: toUnit(c.meters.current, locale), prev: toUnit(c.meters.previous, locale), change: c.meters.change },
    { label: L('Actividades', 'Runs')(locale), now: c.runs.current, prev: c.runs.previous, change: c.runs.change },
    { label: L('Horas', 'Hours')(locale), now: c.movingSeconds.current / 3600, prev: c.movingSeconds.previous / 3600, change: c.movingSeconds.change },
    { label: L('Días corriendo', 'Days running')(locale), now: c.days.current, prev: c.days.previous, change: c.days.change },
  ];
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {rows.map((r) => {
        const max = Math.max(r.now, r.prev, 1);
        return (
          <div key={r.label} style={{ display: 'grid', gridTemplateColumns: '128px 1fr 56px', gap: 12, alignItems: 'center', fontSize: 13 }}>
            <span>
              {r.label}
              <span style={{ display: 'block', fontSize: 12, marginTop: 2 }}>
                <strong>{fmtNumber(r.now, locale)}</strong> <span style={{ color: C.muted }}>· 2025: {fmtNumber(r.prev, locale)}</span>
              </span>
            </span>
            <div style={{ display: 'grid', gap: 3 }}>
              <div title={`2026: ${fmtNumber(r.now, locale)}`} style={{ height: 12, width: `${(r.now / max) * 100}%`, background: C.now, borderRadius: '0 4px 4px 0' }} />
              <div title={`2025: ${fmtNumber(r.prev, locale)}`} style={{ height: 6, width: `${(r.prev / max) * 100}%`, background: C.prev, borderRadius: '0 3px 3px 0' }} />
            </div>
            <span style={{ fontWeight: 700, textAlign: 'right' }}>
              {r.change == null ? '—' : `${r.change >= 0 ? '+' : '−'}${fmtNumber(Math.abs(r.change * 100), locale)}%`}
            </span>
          </div>
        );
      })}
      <Legend items={[{ color: C.now, label: '2026' }, { color: C.prev, label: L('2025 completo', 'All of 2025')(locale) }]} />
    </div>
  );
}

/* E · Runs by distance, natural order */
export function DistanceBars({ s, locale }: { s: WrappedStats; locale: Locale }) {
  const labels = locale === 'es' ? ['< 5 km', '5–10 km', '10–21 km', '21–42 km', '42+ km'] : ['< 3 mi', '3–6 mi', '6–13 mi', '13–26 mi', '26+ mi'];
  const max = Math.max(...s.distanceBuckets, 1);
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {s.distanceBuckets.map((n, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 40px', gap: 12, alignItems: 'center', fontSize: 13 }}>
          <span>{labels[i]}</span>
          <div style={{ background: C.track, height: 18 }}>
            <div title={`${labels[i]}: ${n}`} style={{ height: 18, width: `${(n / max) * 100}%`, background: C.now, borderRadius: '0 4px 4px 0' }} />
          </div>
          <span style={{ fontWeight: 700, textAlign: 'right' }}>{fmtNumber(n, locale)}</span>
        </div>
      ))}
    </div>
  );
}

/* F · Best times as tiles with pace bars (shorter bar = faster) */
export function BestTimes({ s, locale, compact = false }: { s: WrappedStats; locale: Locale; compact?: boolean }) {
  const paces = BEST_EFFORT_KEYS.map((k) => {
    const e = s.bestEfforts[k];
    return e ? e.seconds / (MARATHON[k] / 1000) : null;
  });
  const max = Math.max(...paces.filter((p): p is number => p !== null), 1);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 2 }}>
      {BEST_EFFORT_KEYS.map((k, i) => {
        const e = s.bestEfforts[k];
        const p = paces[i] ?? null;
        return (
          <div key={k} style={{ background: C.track, padding: compact ? 10 : 14, display: 'flex', flexDirection: 'column', gap: compact ? 4 : 6 }}>
            <span style={{ fontSize: 13, color: C.muted }}>{BEST_EFFORT_LABELS[locale][k]}</span>
            <span style={{ fontSize: compact ? 18 : 26, fontWeight: 700, color: e ? C.text : C.muted }}>{e ? fmtDuration(e.seconds) : '—'}</span>
            <span style={{ fontSize: compact ? 10 : 12, color: C.muted }}>{e ? fmtDate(e.date, locale) : L('Tu reto 2027', 'Your 2027 goal')(locale)}</span>
            {p !== null && (
              <>
                <div style={{ height: 6, background: C.grid }}><div style={{ height: 6, width: `${(p / max) * 100}%`, background: C.now }} /></div>
                <span style={{ fontSize: 12 }}>{fmtPace(p, locale)}</span>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* G · 24-hour clock, runs by start hour */
export function HourClock({ s, locale, size = 260 }: { s: WrappedStats; locale: Locale; size?: number }) {
  const hours = Array.from({ length: 24 }, (_, h) => s.grids.hourWeekday.values.reduce((a, row) => a + (row[h] ?? 0), 0));
  const max = Math.max(...hours, 1);
  const R = 100, r0 = 30, cx = 150, cy = 150;
  const peak = hours.indexOf(max);
  const wedge = (h: number, v: number) => {
    const a0 = ((h - 6) / 24) * 2 * Math.PI + 0.02, a1 = ((h - 5) / 24) * 2 * Math.PI - 0.02;
    const r1 = r0 + (R - r0) * (v / max);
    const p = (r: number, a: number) => `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`;
    return `M ${p(r0, a0)} L ${p(r1, a0)} A ${r1} ${r1} 0 0 1 ${p(r1, a1)} L ${p(r0, a1)} A ${r0} ${r0} 0 0 0 ${p(r0, a0)} Z`;
  };
  return (
    <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
      <svg viewBox="0 0 300 300" style={{ width: size, fontFamily: FONT }}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={C.grid} />
        {hours.map((v, h) => (
          <path key={h} d={wedge(h, v)} fill={h === peak ? C.now : v ? C.prev : C.track}>
            <title>{`${fmtHour(h)}: ${v}`}</title>
          </path>
        ))}
        {[0, 6, 12, 18].map((h) => {
          const a = ((h - 6) / 24) * 2 * Math.PI;
          return <text key={h} x={cx + (R + 18) * Math.cos(a)} y={cy + (R + 18) * Math.sin(a) + 5} textAnchor="middle" fontSize={15} fill={C.muted}>{fmtHour(h)}</text>;
        })}
      </svg>
      <div>
        <div style={{ fontSize: 13, color: C.muted }}>{L('Tu hora favorita', 'Your favorite hour')(locale)}</div>
        <div style={{ fontSize: 40, fontWeight: 700, color: C.now }}>{fmtHour(peak)}</div>
        <div style={{ fontSize: 13 }}>{fmtNumber(max, locale)} {L('actividades', 'runs')(locale)}</div>
      </div>
    </div>
  );
}

/* H · Weekday columns, the favorite highlighted */
export function WeekdayBars({ s, locale, height = 180 }: { s: WrappedStats; locale: Locale; height?: number }) {
  const days = s.grids.hourWeekday.values.map((row) => row.reduce((a, b) => a + b, 0));
  const max = Math.max(...days, 1);
  const best = days.indexOf(max);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, alignItems: 'end', height }}>
      {days.map((v, d) => (
        <div key={d} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
          <span style={{ fontSize: 12, fontWeight: d === best ? 700 : 400 }}>{v}</span>
          <div title={`${weekdayName(d, locale)}: ${v}`} style={{ width: '70%', height: `${(v / max) * (height - 60)}px`, background: d === best ? C.now : C.prev, borderRadius: '4px 4px 0 0' }} />
          <span style={{ fontSize: 11, color: C.muted }}>{weekdayName(d, locale).slice(0, 3)}</span>
        </div>
      ))}
    </div>
  );
}

/* I · The year week by week, best week and longest streak marked */
export function WeeklyRhythm({ s, locale, W = 560, H = 180 }: { s: WrappedStats; locale: Locale; W?: number; H?: number }) {
  const { values, lead } = s.grids.year;
  const weeks: number[] = [];
  values.forEach((m, doy) => {
    const w = Math.floor((doy + lead) / 7);
    weeks[w] = (weeks[w] ?? 0) + toUnit(m, locale);
  });
  const bottom = 46;
  const max = Math.max(...weeks, 1);
  const base = H - bottom;
  const monthCol = (m: number) => Math.floor(((Date.UTC(s.year, m, 1) - Date.UTC(s.year, 0, 1)) / 86_400_000 + lead) / 7);
  const bw = W / weeks.length;
  const best = weeks.indexOf(max);
  const startCol = (iso: string) => Math.floor((Number(new Date(`${iso}T00:00:00Z`)) - Date.UTC(s.year, 0, 1)) / 86_400_000 + lead) / 7;
  const streak = s.weekStreak ? [Math.floor(startCol(s.weekStreak.start)), Math.floor(startCol(s.weekStreak.end))] : null;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', fontFamily: FONT }}>
      {weeks.map((v, i) => {
        const h = ((H - bottom - 20) * (v || 0)) / max;
        return (
          <rect key={i} x={i * bw + 1} y={H - bottom - h} width={bw - 2} height={Math.max(h, v ? 2 : 0)} rx={2} fill={i === best ? C.now : C.prev}>
            <title>{`${L('Semana', 'Week')(locale)} ${i + 1}: ${fmtNumber(v || 0, locale, 1)} ${unit(locale)}`}</title>
          </rect>
        );
      })}
      {Array.from({ length: 12 }, (_, m) => (
        <text key={m} x={monthCol(m) * bw + 1} y={base + 14} fontSize={10} fill={C.muted}>{monthShort(m, locale)}</text>
      ))}
      {streak && (
        <g>
          <rect x={streak[0]! * bw} y={base + 22} width={(streak[1]! - streak[0]! + 1) * bw} height={4} fill={C.now} />
          <text x={streak[0]! * bw} y={base + 40} fontSize={11} fill={C.text}>
            {L('Racha', 'Streak')(locale)}: {s.weekStreak!.weeks} {L('semanas', 'weeks')(locale)}
          </text>
        </g>
      )}
      <text x={best * bw + bw / 2} y={H - bottom - ((H - bottom - 20) * max) / max - 6} fontSize={11} textAnchor="middle" fill={C.text} fontWeight={700}>
        {fmtNumber(max, locale)} {unit(locale)}
      </text>
    </svg>
  );
}

/* J · Elevation as Everests */
export function Everests({ s, locale, height }: { s: WrappedStats; locale: Locale; height?: number }) {
  const n = s.everests;
  const full = Math.floor(n);
  const part = n - full;
  const peaks = Array.from({ length: Math.min(full + (part > 0.05 ? 1 : 0), 8) }, (_, i) => (i < full ? 1 : part));
  return (
    <div>
      <svg viewBox="0 0 560 150" preserveAspectRatio="xMinYMax meet" style={{ width: '100%', height }}>
        <line x1={0} x2={560} y1={140} y2={140} stroke={C.grid} />
        {peaks.map((f, i) => {
          const x = 10 + i * 70, w = 120, h = 120;
          return (
            <g key={i}>
              <path d={`M ${x} 140 L ${x + w / 2} ${140 - h} L ${x + w} 140 Z`} fill="none" stroke={C.prev} strokeDasharray="4 3" />
              <clipPath id={`clip${i}`}><rect x={x} y={140 - h * f} width={w} height={h * f} /></clipPath>
              <path d={`M ${x} 140 L ${x + w / 2} ${140 - h} L ${x + w} 140 Z`} fill={C.now} opacity={0.85} clipPath={`url(#clip${i})`} />
            </g>
          );
        })}
      </svg>
      <div style={{ fontSize: 15 }}>
        <strong style={{ color: C.now, fontSize: 28 }}>{fmtElevation(s.elevationMeters, locale)}</strong>{' '}
        = {fmtNumber(n, locale, 1)} {L('veces el Everest', n === 1 ? 'Everest' : 'Everests')(locale)}
      </div>
    </div>
  );
}

/* K · Equivalence as a route */
export function Route({ s, locale, W = 560 }: { s: WrappedStats; locale: Locale; W?: number }) {
  const eq = equivalence(s.meters, locale);
  const ref = eq.reference;
  if (!ref) return <p style={{ color: C.muted }}>{eq.text ?? '—'}</p>;
  const laps = Math.min(ref.times, 6);
  const total = s.meters / ref.meters;
  return (
    <div>
      <svg viewBox={`0 0 ${W} 70`} style={{ width: '100%', fontFamily: FONT }}>
        <line x1={20} x2={W - 20} y1={30} y2={30} stroke={C.grid} strokeWidth={4} strokeLinecap="round" />
        <line x1={20} x2={20 + ((W - 40) * Math.min(total, laps + 1)) / (laps + 1)} y1={30} y2={30} stroke={C.now} strokeWidth={4} strokeLinecap="round" />
        {Array.from({ length: laps + 2 }, (_, i) => (
          <circle key={i} cx={20 + ((W - 40) * i) / (laps + 1)} cy={30} r={i === 0 ? 5 : 7} fill={i <= laps ? C.now : C.bg} stroke={C.now} strokeWidth={2} />
        ))}
        <text x={20} y={60} fontSize={11} fill={C.muted}>0</text>
        <text x={W - 20} y={60} fontSize={11} fill={C.muted} textAnchor="end">{fmtDistance(ref.meters * (laps + 1), locale, 0)}</text>
      </svg>
      <div style={{ fontSize: 15 }}>{eq.text}</div>
    </div>
  );
}

/* L · Monthly pace, faster is higher */
export function PaceLine({ agg, locale, W = 560, H = 200 }: { agg: RunAggregate; locale: Locale; W?: number; H?: number }) {
  const pts = agg.monthlyPaceMeters.map((m, i) => (m > 0 ? { i, p: agg.monthlyPaceSeconds[i]! / (m / 1000) } : null)).filter((v): v is { i: number; p: number } => v !== null);
  if (pts.length < 2) return <p style={{ color: C.muted }}>—</p>;
  const top = 30, bottom = 28, left = 12, right = 12;
  const lo = Math.min(...pts.map((v) => v.p)), hi = Math.max(...pts.map((v) => v.p));
  const pad = Math.max(5, (hi - lo) * 0.2);
  const x = (i: number) => left + ((W - left - right) * i) / 11;
  const y = (p: number) => top + ((H - top - bottom) * (p - (lo - pad))) / (hi - lo + 2 * pad);
  const fastest = pts.reduce((a, b) => (b.p < a.p ? b : a));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', fontFamily: FONT }}>
      <path d={pts.map((v, k) => `${k ? 'L' : 'M'} ${x(v.i)} ${y(v.p)}`).join(' ')} fill="none" stroke={C.now} strokeWidth={2.5} />
      {pts.map((v) => (
        <circle key={v.i} cx={x(v.i)} cy={y(v.p)} r={v === fastest ? 6 : 4} fill={v === fastest ? C.now : C.bg} stroke={C.now} strokeWidth={2}>
          <title>{`${cap(monthName(v.i, locale))}: ${fmtPace(v.p, locale)}`}</title>
        </circle>
      ))}
      <text x={x(fastest.i)} y={y(fastest.p) - 12} textAnchor={anchorAt(x(fastest.i), W)} fontSize={12} fontWeight={700} fill={C.text}>{fmtPace(fastest.p, locale)}</text>
      <text x={0} y={12} fontSize={11} fill={C.muted}>↑ {L('más rápido', 'faster')(locale)}</text>
      {Array.from({ length: 12 }, (_, m) => <text key={m} x={x(m)} y={H - 8} fontSize={10} fill={C.muted} textAnchor="middle">{monthShort(m, locale)}</text>)}
    </svg>
  );
}
