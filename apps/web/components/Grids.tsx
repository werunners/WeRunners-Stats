import { BRAND } from '@/lib/site';

/** Unstyled grids to validate the data (spec §7); the final style comes in phase 2. */

export function HourWeekdayGrid({ levels, values, weekdays, hours }: { levels: number[][]; values: number[][]; weekdays: string[]; hours: string[] }) {
  const cell = 18;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `40px repeat(24, ${cell}px)`, gap: 3, fontSize: 10 }}>
      <span />
      {hours.map((h, i) => (
        <span key={h} style={{ writingMode: 'vertical-rl', opacity: i % 3 === 0 ? 0.8 : 0 }}>{h}</span>
      ))}
      {levels.map((row, d) => [
        <span key={`d${d}`} style={{ alignSelf: 'center' }}>{weekdays[d]}</span>,
        ...row.map((level, h) => (
          <div key={`${d}-${h}`} title={`${weekdays[d]} ${hours[h]}: ${values[d]?.[h] ?? 0}`}
            style={{ width: cell, height: cell, borderRadius: 3, background: BRAND.levels[level] }} />
        )),
      ])}
    </div>
  );
}

/** 53 weeks × 7 days, Monday-first columns (based on claudeWrapped's ContribGraph). */
export function YearGrid({ levels, values, lead, year }: { levels: number[]; values: number[]; lead: number; year: number }) {
  const cell = 11;
  const total = Math.ceil((lead + levels.length) / 7) * 7;
  const cells: (number | null)[] = [
    ...Array<null>(lead).fill(null),
    ...levels,
    ...Array<null>(total - lead - levels.length).fill(null),
  ];
  return (
    <div role="img" aria-label={`Distancia diaria de ${year}`}
      style={{ display: 'grid', gridAutoFlow: 'column', gridTemplateRows: `repeat(7, ${cell}px)`, gridAutoColumns: `${cell}px`, gap: 2 }}>
      {cells.map((level, i) => {
        const doy = i - lead;
        return (
          <div key={i} title={level === null ? undefined : `${doy + 1}: ${values[doy] ?? 0} m`}
            style={level === null ? { width: cell, height: cell } : { width: cell, height: cell, borderRadius: 2, background: BRAND.levels[level] }} />
        );
      })}
    </div>
  );
}
