'use client';
/** Debug-only gallery of graphic options (A–M) for the cards and packaging. */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { deriveStats, fmtNumber, type Locale } from '@werunners/core';
import type { DebugData } from '@/lib/stats';
import { demoAggregate } from '@/lib/demoData';
import { HeatmapCanvas } from './HeatmapCanvas';
import {
  BestTimes, C, Cumulative, DistanceBars, Everests, Hero, HourClock, Legend, MonthlyBars, PaceLine, Route,
  toUnit, unit, VersusRows, WeekdayBars, WeeklyRhythm,
} from './charts';

function Card({ id, title, note, children }: { id: string; title: string; note: string; children: ReactNode }) {
  return (
    <section style={{ background: C.bg, border: `1px solid ${C.grid}`, padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'baseline' }}>
        <span style={{ color: C.bg, background: C.now, fontWeight: 700, padding: '2px 8px', fontSize: 13 }}>{id}</span>
        <h2 style={{ fontSize: 18, margin: 0 }}>{title}</h2>
      </div>
      {children}
      <p style={{ margin: 0, fontSize: 12, color: C.muted, lineHeight: 1.5 }}>{note}</p>
    </section>
  );
}


export function ChartGallery() {
  const [data, setData] = useState<Pick<DebugData, 'aggregate'> | null>(null);
  const [demo, setDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locale, setLocale] = useState<Locale>('es');
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('demo') === '1') {
      setDemo(true);
      setData({ aggregate: demoAggregate() });
      return;
    }
    void fetch('/api/debug/data', { cache: 'no-store' })
      .then(async (r) => (r.ok ? setData(await r.json()) : setError(r.status === 401 ? 'No hay sesión de Strava.' : `Error ${r.status}`)));
  }, []);
  const s = useMemo(() => (data ? deriveStats(data.aggregate) : null), [data]);
  if (error) return <main style={{ padding: 40 }}>{error} <a href="/">Conectar</a></main>;
  if (!data || !s) return <main style={{ padding: 40 }}>Cargando…</main>;
  const agg = data.aggregate;
  const t = (es: string, en: string) => (locale === 'es' ? es : en);

  return (
    <main style={{ maxWidth: 1240, margin: '0 auto', padding: '32px 24px 80px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0 }}>{t('Opciones gráficas', 'Graphic options')}{demo && <span style={{ fontSize: 14, color: C.bg, background: C.prev, padding: '2px 8px', marginLeft: 12, verticalAlign: 'middle' }}>{t('datos de ejemplo', 'sample data')}</span>}</h1>
          <p style={{ margin: '4px 0 0', color: C.muted }}>
            {demo ? t('Con datos inventados para diseñar sin Strava.', 'With made-up data to design without Strava.') : t('Con tus datos reales.', 'With your real data.')}{' '}{t('Elige por letra cuáles van en la tarjeta y cuáles en el empaque.', 'Pick by letter which go on the card and which on the packaging.')}{' '}
            <a href="/debug">← /debug</a>
          </p>
        </div>
        <div style={{ display: 'flex', border: `1px solid ${C.grid}` }}>
          {(['es', 'en'] as const).map((l) => (
            <button key={l} onClick={() => setLocale(l)} style={{ padding: '8px 16px', border: 0, background: locale === l ? C.now : 'transparent', color: locale === l ? C.bg : C.text, fontWeight: 700 }}>
              {l === 'es' ? 'ES · km' : 'EN · mi'}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(520px, 1fr))', gap: 20 }}>
        <Card id="A" title={t('Número protagonista + datos clave', 'Hero number + key stats')} note={t('Tarjeta: la distancia manda y cuatro datos la acompañan. La etiqueta compara contra 2025.', 'Card: distance leads, four stats support it. The tag compares with 2025.')}>
          <Hero s={s} locale={locale} />
        </Card>
        <Card id="B" title={t('Kilómetros por mes', 'Miles per month')} note={t('Tarjeta o reverso: barra verde = 2026, barra delgada azul = 2025. Solo se rotula el mejor mes.', 'Card or back: green = 2026, thin blue = 2025. Only the best month is labeled.')}>
          <MonthlyBars s={s} prev={agg.previous?.monthlyMeters ?? null} locale={locale} />
          <Legend items={[{ color: C.now, label: '2026' }, { color: C.prev, label: '2025' }]} />
        </Card>
        <Card id="C" title={t('Carrera contra tu 2025', 'Race against your 2025')} note={t('Kilómetros acumulados mes a mes. Muestra en qué momento del año rebasaste (o no) a tu yo de 2025.', 'Cumulative distance by month. Shows when you passed (or not) your 2025 self.')}>
          <Cumulative agg={agg} s={s} locale={locale} />
        </Card>
        <Card id="D" title="2026 vs. 2025" note={t('Cada fila con su propia escala; el porcentaje es el dato. Ideal para el reverso del empaque.', 'Each row has its own scale; the percentage is the point. Good for the back of the packaging.')}>
          <VersusRows s={s} locale={locale} />
        </Card>
        <Card id="E" title={t('Mejores tiempos', 'Best times')} note={t('Frente del empaque: tiempo grande, fecha y ritmo. La barra es el ritmo por km (más corta = más rápido).', 'Front of the packaging: big time, date and pace. The bar is pace per mile (shorter = faster).')}>
          <BestTimes s={s} locale={locale} />
        </Card>
        <Card id="F" title={t('Actividades por distancia', 'Runs by distance')} note={t('Barras horizontales en el orden natural de las distancias.', 'Horizontal bars in the natural order of distances.')}>
          <DistanceBars s={s} locale={locale} />
        </Card>
        <Card id="G" title={t('Reloj de 24 horas', '24-hour clock')} note={t('A qué hora empiezas a correr. Más gráfico que la rejilla día × hora; la hora favorita en verde.', 'When you start running. More graphic than the day × hour grid; favorite hour in green.')}>
          <HourClock s={s} locale={locale} />
        </Card>
        <Card id="H" title={t('Días de la semana', 'Days of the week')} note={t('Siete columnas; el día favorito resaltado.', 'Seven columns; favorite day highlighted.')}>
          <WeekdayBars s={s} locale={locale} />
        </Card>
        <Card id="I" title={t('Tu año semana a semana', 'Your year week by week')} note={t('53 barras de distancia semanal; la mejor semana en verde y la racha más larga subrayada.', '53 weekly distance bars; best week in green, longest streak underlined.')}>
          <WeeklyRhythm s={s} locale={locale} />
        </Card>
        <Card id="J" title={t('Desnivel en Everests', 'Elevation in Everests')} note={t('Cada montaña es un Everest (8,849 m); la última se llena en proporción.', 'Each peak is one Everest (29,032 ft); the last one fills in proportion.')}>
          <Everests s={s} locale={locale} />
        </Card>
        <Card id="K" title={t('Tu distancia como ruta', 'Your distance as a route')} note={t('La equivalencia (§7.1) dibujada: cada punto es un tramo de la referencia.', 'The equivalence (§7.1) drawn: each dot is one leg of the reference.')}>
          <Route s={s} locale={locale} />
        </Card>
        <Card id="L" title={t('Tu ritmo mes a mes', 'Your pace month by month')} note={t('Línea de ritmo promedio por mes; arriba es más rápido. Se rotula el mes más rápido.', 'Average pace by month; up is faster. The fastest month is labeled.')}>
          <PaceLine agg={agg} locale={locale} />
        </Card>
        <Card id="M" title={t('Mapa de calor como fondo', 'Heatmap as background')} note={t('Tarjeta: el mapa de fondo con el número encima.', 'Card: the map as background with the number on top.')}>
          <div style={{ position: 'relative' }}>
            {agg.heatmap ? <HeatmapCanvas heatmap={agg.heatmap} size={520} /> : <div style={{ height: 300, background: C.track }} />}
            <div style={{ position: 'absolute', left: 24, bottom: 24 }}>
              <div style={{ fontSize: 13, color: C.muted }}>We Runners · 2026 Stats</div>
              <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1 }}>{fmtNumber(toUnit(s.meters, locale), locale)} <span style={{ fontSize: 24 }}>{unit(locale)}</span></div>
            </div>
          </div>
        </Card>
      </div>
    </main>
  );
}
