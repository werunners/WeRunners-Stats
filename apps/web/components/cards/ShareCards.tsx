'use client';
/**
 * The four share cards (spec fase 2 §4), measured from the approved mockups in
 * specs/tarjetas/referencia. Every number comes from `cardNumbers()`; words from cards.i18n.ts.
 */
import type { CardNumbers, Heatmap, Locale } from '@werunners/core';
import { cardText } from './cards.i18n';
import { CARD, CardRoot, FitRow, Footer, HeatmapBg, Logo, MonthBars, Panel, Title, type CardId } from './parts';

export interface CardProps {
  n: CardNumbers;
  locale: Locale;
  heatmap: Heatmap | null;
}

const label = (size: number, extra?: React.CSSProperties): React.CSSProperties => ({ fontSize: size, letterSpacing: '0.2em', fontWeight: 500, color: CARD.muted, ...extra });

function heroSub(n: CardNumbers, locale: Locale) {
  const t = cardText(locale);
  return [`${n.runs} ${t.activities(n.runs === '1')}`, `${n.hours} h`, n.pace && `${n.pace} /${n.unit}`].filter(Boolean).join(' · ');
}

function bestMonthText(n: CardNumbers, locale: Locale) {
  const t = cardText(locale);
  return n.bestMonth === null ? '' : t.bestMonth(t.monthsLong[n.bestMonth]!);
}

/** Value with a smaller unit after it ("42.9 km"); "—" without a longest run. */
function ValueUnit({ value, unit, unitSize, gap, unitColor = CARD.muted }: { value: string | null; unit: string; unitSize: number; gap: number; unitColor?: string }) {
  if (value === null) return <>—</>;
  return <>{value}<span style={{ fontSize: unitSize, fontWeight: 500, color: unitColor, marginLeft: gap }}>{unit}</span></>;
}

/* ---------- Opción 1 · Tarjetas de datos · Vertical (1080×1920) ---------- */

export function CardDataVertical({ n, locale, heatmap }: CardProps) {
  const t = cardText(locale);
  const tile = (lbl: string, value: React.ReactNode, sub: string | null) => (
    <Panel radius={26} bar={10} padding="34px 34px 34px 50px" height={250}>
      <div style={label(22)}>{lbl}</div>
      <div style={{ fontSize: 92, fontWeight: 700, lineHeight: 1, marginTop: 11, letterSpacing: '-0.02em' }}>{value}</div>
      {sub && <div style={{ fontSize: 26, color: CARD.muted, marginTop: 2 }}>{sub}</div>}
    </Panel>
  );
  return (
    <CardRoot id="datos-vertical" bg={CARD.navyDeep}>
      <HeatmapBg heatmap={heatmap} W={1080} H={1920} glow={0.22} line={0.32} />
      <div style={{ position: 'absolute', left: 72, top: 80, width: 936, display: 'flex', flexDirection: 'column', gap: 32 }}>
        {/* 88, not the mockup's 96: "My 2026 running stats" must stay on one line. */}
        <Title before={t.titleBefore} after={t.titleAfter} size={88} />
        <Panel radius={36} bar={14} padding="44px 44px 44px 64px">
          <div style={{ fontSize: 40, letterSpacing: '0.2em', fontWeight: 700 }}>{t.heroLabel}</div>
          <FitRow base={300} gap={18} style={{ marginTop: 6 }}
            numberStyle={{ fontWeight: 700, lineHeight: 1.08, letterSpacing: '-0.05em', color: CARD.green }}
            after={<span style={{ fontSize: 96, fontWeight: 500 }}>{n.unit}</span>}>
            {n.total}
          </FitRow>
          <div style={{ fontSize: 40, color: CARD.muted, marginTop: 14 }}>{heroSub(n, locale)}</div>
        </Panel>
        <Panel radius={30} bar={10} padding="30px 30px 30px 46px">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div style={label(22)}>{t.monthsLabel[n.unit]}</div>
            <span style={{ fontSize: 28, fontWeight: 700 }}>{bestMonthText(n, locale)}</span>
          </div>
          <div style={{ marginTop: 10 }}>
            <MonthBars values={n.monthly} texts={n.monthlyText} best={n.bestMonth} labels={t.months} W={856} H={310} bottom={32} top={34} labelSize={24} valueSize={26} />
          </div>
        </Panel>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 24 }}>
          {tile(t.longestLabel, <ValueUnit value={n.longest} unit={n.unit} unitSize={39} gap={11} />, n.longestDate)}
          {tile(t.daysLabel, n.daysRunning, t.daysSub(n.daysInYear))}
          {tile(t.activitiesLabel, n.runs, t.activitiesSub)}
          {tile(t.hoursLabel, <ValueUnit value={n.hours} unit="h" unitSize={39} gap={11} />, t.hoursSub)}
        </div>
        <Footer text={t.footer1} logo={128} gap={17} small={24} big={40} strava={170} style={{ marginTop: 4 }} />
      </div>
    </CardRoot>
  );
}

/* ---------- Opción 1 · Tarjetas de datos · Horizontal (1200×675) ---------- */

export function CardDataHorizontal({ n, locale, heatmap }: CardProps) {
  const t = cardText(locale);
  const tile = (lbl: string, value: React.ReactNode, sub: string | null) => (
    <Panel radius={16} bar={6} padding="16px 16px 16px 28px" height={124}>
      <div style={label(13)}>{lbl}</div>
      <div style={{ fontSize: 44, fontWeight: 700, lineHeight: 1, marginTop: 6, letterSpacing: '-0.02em' }}>{value}</div>
      {sub && <div style={{ fontSize: 14, color: CARD.muted, marginTop: 2 }}>{sub}</div>}
    </Panel>
  );
  const pair = { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 } as const;
  return (
    <CardRoot id="datos-horizontal" bg={CARD.navyDeep}>
      <HeatmapBg heatmap={heatmap} W={1200} H={675} glow={0.15} line={0.22} />
      <Title before={t.titleBefore} after={t.titleAfter} size={54} style={{ position: 'absolute', left: 40, top: 32, right: 40 }} />
      <div style={{ position: 'absolute', left: 40, top: 100, width: 560, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Panel radius={22} bar={9} padding="26px 26px 26px 41px" height={330}>
          <div style={{ fontSize: 20, letterSpacing: '0.2em', fontWeight: 700 }}>{t.heroLabel}</div>
          <FitRow base={190} gap={10}
            numberStyle={{ fontWeight: 700, lineHeight: 1.08, letterSpacing: '-0.05em', color: CARD.green }}
            after={<span style={{ fontSize: 54, fontWeight: 500 }}>{n.unit}</span>}>
            {n.total}
          </FitRow>
          <div style={{ fontSize: 22, color: CARD.muted, marginTop: 4 }}>{heroSub(n, locale)}</div>
        </Panel>
        <div style={pair}>
          {tile(t.longestLabel, <ValueUnit value={n.longest} unit={n.unit} unitSize={18} gap={5} />, n.longestDate)}
          {tile(t.daysLabel, n.daysRunning, t.daysSubShort(n.daysInYear))}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 624, top: 100, width: 536, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Panel radius={22} bar={6} padding="16px 16px 16px 28px" height={330}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div style={label(12)}>{t.monthsLabel[n.unit]}</div>
            <span style={{ fontSize: 15, fontWeight: 700 }}>{bestMonthText(n, locale)}</span>
          </div>
          <div style={{ marginTop: 10 }}>
            <MonthBars values={n.monthly} texts={n.monthlyText} best={n.bestMonth} labels={t.months} W={488} H={250} bottom={20} top={22} labelSize={13} valueSize={15} />
          </div>
        </Panel>
        <div style={pair}>
          {tile(t.activitiesLabel, n.runs, null)}
          {tile(t.hoursLabel, <ValueUnit value={n.hours} unit="h" unitSize={18} gap={5} />, null)}
        </div>
      </div>
      <Footer text={t.footer1} logo={74} gap={10} small={14} big={23} strava={110} style={{ position: 'absolute', left: 40, right: 40, bottom: 22 }} />
    </CardRoot>
  );
}

/* ---------- Opción 2 · Dorsal ---------- */

interface BibSize {
  W: number; H: number; hole: number; inset: number;
  band: { mt: number; mx: number; h: number; r: number; px: number; logo: number; gap: number; text: number };
  number: number; numberMt: number; numberPx: number; unit: number; unitMt: number; row: number; rowMt: number; rowGap: number;
}
const BIB_V: BibSize = {
  W: 960, H: 690, hole: 26, inset: 27,
  band: { mt: 34, mx: 80, h: 96, r: 20, px: 30, logo: 70, gap: 16, text: 36 },
  number: 330, numberMt: 40, numberPx: 60, unit: 34, unitMt: 46, row: 36, rowMt: 26, rowGap: 48,
};
const BIB_H: BibSize = {
  W: 620, H: 480, hole: 16, inset: 18,
  band: { mt: 20, mx: 54, h: 56, r: 12, px: 18, logo: 42, gap: 10, text: 21 },
  number: 210, numberMt: 22, numberPx: 40, unit: 20, unitMt: 30, row: 22, rowMt: 20, rowGap: 28,
};

/** The race bib: off-white, four navy safety-pin holes, green band, big total in navy (green on white does not read). */
function Bib({ n, locale, z }: { n: CardNumbers; locale: Locale; z: BibSize }) {
  const t = cardText(locale);
  const b = z.band;
  const far = (side: number) => side - z.inset - z.hole;
  const holes = [[z.inset, z.inset], [far(z.W), z.inset], [z.inset, far(z.H)], [far(z.W), far(z.H)]];
  return (
    <>
      {holes.map(([x, y], i) => (
        <span key={i} style={{ position: 'absolute', left: x, top: y, width: z.hole, height: z.hole, borderRadius: '50%', background: CARD.navy, boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.35)' }} />
      ))}
      <div style={{ margin: `${b.mt}px ${b.mx}px 0`, height: b.h, borderRadius: b.r, background: CARD.green, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `0 ${b.px}px` }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: b.gap }}>
          <Logo width={b.logo} navy />
          <span style={{ fontSize: b.text, fontWeight: 700 }}>We Runners</span>
        </span>
        <span style={{ fontSize: b.text, fontWeight: 700 }}>2026 Stats</span>
      </div>
      <FitRow base={z.number} style={{ marginTop: z.numberMt, padding: `0 ${z.numberPx}px` }}
        numberStyle={{ fontWeight: 700, lineHeight: 1, letterSpacing: '-0.05em', margin: '0 auto' }}>
        {n.total}
      </FitRow>
      <div style={{ textAlign: 'center', fontSize: z.unit, fontWeight: 700, letterSpacing: '0.22em', marginTop: z.unitMt }}>{t.bibUnit[n.unit]}</div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: z.rowGap, marginTop: z.rowMt, fontSize: z.row, color: CARD.blue }}>
        <span><b style={{ color: CARD.navy }}>{n.runs}</b> {t.activities(n.runs === '1')}</span>
        <span><b style={{ color: CARD.navy }}>{n.hours}</b> {t.hoursWord(n.hours === '1')}</span>
      </div>
    </>
  );
}

function BigStat({ title, value, sub, sizes }: { title: string; value: React.ReactNode; sub: string | null; sizes: [number, number, number, number] }) {
  const [titleSize, valueSize, , subSize] = sizes;
  return (
    <div>
      <div style={{ fontSize: titleSize, color: CARD.muted }}>{title}</div>
      <div style={{ fontSize: valueSize, fontWeight: 700, color: CARD.green, lineHeight: 1, letterSpacing: '-0.03em', marginTop: 4, whiteSpace: 'nowrap' }}>{value}</div>
      {sub && <div style={{ fontSize: subSize, marginTop: 6 }}>{sub}</div>}
    </div>
  );
}

export function CardBibVertical({ n, locale, heatmap }: CardProps) {
  const t = cardText(locale);
  return (
    <CardRoot id="dorsal-vertical" bg={CARD.navy}>
      <HeatmapBg heatmap={heatmap} W={1080} H={1920} glow={0.13} line={0.2} />
      {/* One or two lines (it depends on the language): centered in the space above the bib. */}
      <div style={{ position: 'absolute', left: 60, right: 60, top: 60, height: 230, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Title before={t.titleBefore} after={t.titleAfter} size={100} style={{ textAlign: 'center' }} />
      </div>
      <div style={{ position: 'absolute', left: 60, top: 316, width: 960, height: 690, borderRadius: 36, background: CARD.offWhite, color: CARD.navy, overflow: 'hidden', transform: 'rotate(-1.5deg)', boxShadow: '0 24px 50px rgba(0,0,0,0.4)' }}>
        <Bib n={n} locale={locale} z={BIB_V} />
      </div>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 1100 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={label(24)}>{t.monthsLabel[n.unit]}</span>
          <span style={{ fontSize: 28, fontWeight: 700 }}>{bestMonthText(n, locale)}</span>
        </div>
        <div style={{ marginTop: 10 }}>
          <MonthBars values={n.monthly} texts={n.monthlyText} best={n.bestMonth} labels={t.months} W={960} H={280} bottom={30} top={32} labelSize={22} valueSize={24} />
        </div>
      </div>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 1470, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 40 }}>
        <BigStat title={t.longestTitle} value={<ValueUnit value={n.longest} unit={n.unit} unitSize={60} gap={15} unitColor={CARD.green} />} sub={n.longestDate} sizes={[30, 150, 60, 28]} />
        <BigStat title={t.daysTitle} value={n.daysRunning} sub={t.daysSub(n.daysInYear)} sizes={[30, 150, 60, 28]} />
      </div>
      <Footer text={t.footer1} logo={128} gap={17} small={24} big={40} strava={170} style={{ position: 'absolute', left: 60, right: 60, bottom: 72 }} />
    </CardRoot>
  );
}

export function CardBibHorizontal({ n, locale }: CardProps) {
  // No heatmap on this one (spec §4.4).
  const t = cardText(locale);
  return (
    <CardRoot id="dorsal-horizontal" bg={CARD.navy}>
      <Title before={t.titleBefore} after={t.titleAfter} size={66} style={{ position: 'absolute', left: 40, right: 40, top: 30, textAlign: 'center' }} />
      <div style={{ position: 'absolute', left: 40, top: 136, width: 620, height: 480, borderRadius: 24, background: CARD.offWhite, color: CARD.navy, overflow: 'hidden', boxShadow: '0 18px 40px rgba(0,0,0,0.35)' }}>
        <Bib n={n} locale={locale} z={BIB_H} />
      </div>
      <div style={{ position: 'absolute', left: 700, top: 136, width: 460, display: 'flex', flexDirection: 'column', gap: 26 }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={label(14)}>{t.monthsLabel[n.unit]}</span>
            <span style={{ fontSize: 15, fontWeight: 700 }}>{bestMonthText(n, locale)}</span>
          </div>
          <div style={{ marginTop: 6 }}>
            <MonthBars values={n.monthly} texts={n.monthlyText} best={n.bestMonth} labels={t.months} W={460} H={200} bottom={20} top={22} labelSize={13} valueSize={15} />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 20 }}>
          <BigStat title={t.longestTitle} value={<ValueUnit value={n.longest} unit={n.unit} unitSize={24} gap={6} unitColor={CARD.green} />} sub={n.longestDate} sizes={[16, 60, 24, 15]} />
          <BigStat title={t.daysTitle} value={n.daysRunning} sub={t.daysSubShort(n.daysInYear)} sizes={[16, 60, 24, 15]} />
        </div>
      </div>
      <Footer text={t.footer1} logo={64} gap={10} small={13} big={20} strava={110} style={{ position: 'absolute', left: 700, right: 40, bottom: 34, alignItems: 'flex-end' }} />
    </CardRoot>
  );
}

export const CARDS: { id: CardId; Component: (p: CardProps) => React.JSX.Element }[] = [
  { id: 'datos-vertical', Component: CardDataVertical },
  { id: 'datos-horizontal', Component: CardDataHorizontal },
  { id: 'dorsal-vertical', Component: CardBibVertical },
  { id: 'dorsal-horizontal', Component: CardBibHorizontal },
];
