'use client';
/**
 * The runner's flow after connecting: loader → five story cards → (share card and
 * product, still to be defined). Cards are drawn at a fixed 9:16 design size and
 * scaled to the screen, so they can later be exported as share images unchanged.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { deriveStats, fmtNumber, funFacts, type Locale, type RunAggregate, type WrappedStats } from '@werunners/core';
import type { StatsData, SyncResult } from '@/lib/stats';
import { activityBucket, roundTo, track, type Events } from '@/lib/analytics';
import { demoAggregate } from '@/lib/demoData';
import { APP_HOST, promoUrl } from '@/lib/site';
import { HeatmapCanvas } from './HeatmapCanvas';
import { Loader, LOADER_PHRASES, PHRASE_MS } from './Loader';
import {
  CountUp,
  DistanceQuote,
  Places,
  BestTimes, C, Cumulative, DistanceBars, Everests, Hero, HourBars, L, Legend, MonthlyBars, PaceLine,
  toUnit, unit, VersusRows, WeekdayBars, WeeklyRhythm,
} from './charts';

/** Design size of a card (9:16). Content width is DESIGN_W - 2 * PAD. */
const DESIGN_W = 400;
const DESIGN_H = 711;
const PAD = 22;
const INNER = DESIGN_W - PAD * 2;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <h3 style={{ margin: 0, fontSize: 12, fontWeight: 500, letterSpacing: 1, textTransform: 'uppercase', color: C.muted }}>{title}</h3>
      {children}
    </section>
  );
}

function CardFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="wr-card" style={{ width: DESIGN_W, height: DESIGN_H, padding: `26px ${PAD}px 14px`, background: C.bg, display: 'flex', flexDirection: 'column', gap: 16, overflow: 'hidden' }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 26, lineHeight: 1.1 }}>{title}</h2>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: C.muted, flexShrink: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/werunners-logo-white.svg" alt="" width={22} />
          2026 Stats
        </span>
      </header>
      {children}
      <footer style={{ marginTop: 'auto', display: 'flex', flexShrink: 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/strava/api_logo_pwrdBy_strava_stack_white.svg" alt="Powered by Strava" width={62} height={21} />
      </footer>
    </div>
  );
}

/** Stable id of the promo card for analytics and its UTM campaign. */
const PROMO_ID = 'we_runners_clubs';

/** Promo card for the We Runners platform (between the routes and the consistency cards). */
function PromoCard({ s, locale }: { s: WrappedStats; locale: Locale }) {
  const t = (es: string, en: string) => L(es, en)(locale);
  const dist = `${fmtNumber(toUnit(s.meters, locale), locale)} ${unit(locale)}`;
  // Illustrative leaderboard (positions are not real standings): We Runners clubs around "your" one.
  const board = [
    { rank: 1, w: 92, name: 'Solo Running Club', logo: '/images/logo-solo.webp' },
    { rank: 2, w: 78, name: null, logo: null },
    { rank: 3, w: 66, name: 'Higher Running ↑', logo: '/images/logo-higher.webp' },
    { rank: 4, w: 56, name: 'Hayahay', logo: '/images/logo-hayanay.webp' },
  ];
  const pillars: [string, string][] = [
    [t('Un runner, un running club', 'One runner, one running club'), t('Tu esfuerzo es de tu club, no se reparte entre varios.', 'Your effort belongs to your club, not split across many.')],
    [t('Tus datos cuentan', 'Your data counts'), t('Conecta Garmin, Polar o Suunto y cada km suma solo.', 'Connect Garmin, Polar or Suunto and every mile adds up.')],
    [t('Running clubs de todo el mundo', 'Running clubs worldwide'), t('Leaderboards cada semana y cada mes.', 'Leaderboards every week and every month.')],
  ];
  return (
    <div className="wr-card" style={{ width: DESIGN_W, height: DESIGN_H, padding: `40px ${PAD}px ${PAD}px`, background: `radial-gradient(120% 70% at 100% 0%, ${C.now}26 0%, transparent 55%), ${C.bg}`, display: 'flex', flexDirection: 'column', gap: 18, overflow: 'hidden' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/werunners-logo-white.svg" alt="" width={34} />
        <div style={{ display: 'grid', gap: 2 }}>
          <span style={{ fontSize: 16, fontWeight: 700 }}>We Runners</span>
          <span style={{ fontSize: 12, color: C.muted }}>{t('El hub global de running clubs', 'The global hub for running clubs')}</span>
        </div>
      </header>

      <h2 style={{ margin: 0, fontSize: 30, lineHeight: 1.1 }}>
        {t('Tus ', 'Your ')}<span style={{ color: C.now }}>{dist}</span>
        {t(' pueden sumar para tu running club.', ' can count for your running club.')}
      </h2>

      <div aria-hidden style={{ display: 'grid', gap: 8 }}>
        {board.map((r, k) => (
          <div key={r.rank} style={{ display: 'grid', gridTemplateColumns: '22px 1fr', gap: 10, alignItems: 'center' }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: r.name ? C.muted : C.now }}>{r.rank}</span>
            {r.name ? (
              <div className="wr-grow-x" style={{ ['--d' as string]: `${500 + k * 140}ms`, height: 30, width: `${r.w}%`, borderRadius: '0 6px 6px 0', background: C.track, border: `1px solid ${C.grid}`, display: 'flex', alignItems: 'center', gap: 8, padding: '0 8px', color: C.text, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.logo!} alt="" width={20} height={20} style={{ borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                <span>{r.name}</span>
              </div>
            ) : (
              <div className="wr-grow-x wr-glow" style={{ ['--d' as string]: `${500 + k * 140}ms`, height: 34, width: `${r.w}%`, borderRadius: '0 6px 6px 0', background: C.now, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px', color: C.bg, fontWeight: 700, fontSize: 14 }}>
                <span>{t('Tu club', 'Your club')}</span>
                <span>+{dist}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gap: 12 }}>
        {pillars.map(([title, body]) => (
          <div key={title} style={{ display: 'grid', gridTemplateColumns: '12px 1fr', gap: 10 }}>
            <span style={{ width: 8, height: 8, marginTop: 6, background: C.now, borderRadius: 2 }} />
            <div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{title}</div>
              <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.4 }}>{body}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 'auto', display: 'grid', gap: 8, justifyItems: 'center' }}>
        <a
          href={promoUrl(PROMO_ID)}
          target="_blank"
          rel="noopener"
          onClick={(e) => {
            e.stopPropagation();
            track('promo_card_click', { promo_id: PROMO_ID, destination: 'w3runn3rs', link_domain: APP_HOST });
          }}
          style={{ width: '100%', textAlign: 'center', background: C.now, color: C.bg, padding: '14px 20px', fontWeight: 700, fontSize: 17, textDecoration: 'none', borderRadius: 6 }}
        >
          {t('Únete gratis a We Runners →', 'Join We Runners for free →')}
        </a>
        <span style={{ fontSize: 12, color: C.muted }}>{APP_HOST}</span>
      </div>
    </div>
  );
}

/** Favorite weekday and kudos, side by side, each with its fixed fun line. */
function FunTiles({ s, locale }: { s: WrappedStats; locale: Locale }) {
  const f = funFacts(s, locale);
  const t = (es: string, en: string) => L(es, en)(locale);
  const tiles = [
    f.weekday && { label: t('Tu día favorito', 'Your favorite day'), value: f.weekday.name, sub: f.weekday.runs, line: f.weekday.line },
    { label: t('Kudos recibidos', 'Kudos received'), value: f.kudos.total, sub: f.kudos.perRun, line: f.kudos.line },
  ].filter((x) => x !== null);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${tiles.length}, 1fr)`, gap: 10 }}>
      {tiles.map((x) => (
        <div key={x.label} style={{ background: C.track, border: `1px solid ${C.grid}`, padding: '10px 12px', display: 'grid', gap: 2, alignContent: 'start' }}>
          <span style={{ fontSize: 11, color: C.muted, textTransform: 'uppercase', letterSpacing: 0.5 }}>{x.label}</span>
          <span style={{ fontSize: 24, fontWeight: 700, color: C.now, lineHeight: 1.1 }}>{x.value}</span>
          {x.sub && <span style={{ fontSize: 12, color: C.muted }}>{x.sub}</span>}
          <span style={{ fontSize: 12, lineHeight: 1.35, marginTop: 4 }}>{x.line}</span>
        </div>
      ))}
    </div>
  );
}

function cards(agg: RunAggregate, s: WrappedStats, locale: Locale) {
  const t = (es: string, en: string) => L(es, en)(locale);
  const pending = agg.bestEffortsSource === 'pending';
  return [
    <CardFrame key="total" title={t('Tu 2026', 'Your 2026')}>
      <Hero s={s} locale={locale} compact />
      <Section title={t('Kilómetros por mes', 'Miles per month')}>
        <MonthlyBars s={s} prev={agg.previous?.monthlyMeters ?? null} locale={locale} W={INNER} H={150} />
        <Legend items={[{ color: C.now, label: '2026' }, { color: C.prev, label: '2025' }]} />
      </Section>
      <Section title={pending ? t('Mejores tiempos (aún calculando)', 'Best times (still counting)') : t('Mejores tiempos', 'Best times')}>
        <BestTimes s={s} locale={locale} compact />
      </Section>
    </CardFrame>,

    <CardFrame key="versus" title={t('Tú contra tu 2025', 'You vs. your 2025')}>
      <Section title={t('Kilómetros acumulados', 'Cumulative miles')}>
        <Cumulative agg={agg} s={s} locale={locale} W={INNER} H={170} />
      </Section>
      <VersusRows s={s} locale={locale} />
      <Section title={t('Actividades por distancia', 'Runs by distance')}>
        <DistanceBars s={s} locale={locale} />
      </Section>
    </CardFrame>,

    <CardFrame key="rutas" title={t('Tus rutas', 'Your routes')}>
      {agg.heatmap ? (
        <div className="wr-reveal" style={{ margin: `0 -${PAD}px`, ['--d' as string]: '250ms' }}>
          <HeatmapCanvas heatmap={agg.heatmap} size={DESIGN_W} />
        </div>
      ) : (
        <p style={{ color: C.muted }}>{t('Tus actividades no tienen rutas con GPS.', 'Your runs have no GPS routes.')}</p>
      )}
      <div style={{ marginTop: 'auto' }}>
        <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1, color: C.now }}>
          <CountUp value={toUnit(s.meters, locale)} format={(v) => fmtNumber(v, locale)} duration={1600} wait={900} /> <span style={{ fontSize: 24, color: C.text }}>{unit(locale)}</span>
        </div>
        <div style={{ fontSize: 15, marginTop: 6 }}>
          {fmtNumber(s.runs, locale)} {t('actividades por tus calles', 'runs through your streets')}
        </div>
      </div>
    </CardFrame>,

    <PromoCard key="promo" s={s} locale={locale} />,

    <CardFrame key="constancia" title={t('Tu constancia', 'Your consistency')}>
      <Section title={t('Semana a semana', 'Week by week')}>
        <WeeklyRhythm s={s} locale={locale} W={INNER} H={160} />
      </Section>
      <Section title={t('Días de la semana', 'Days of the week')}>
        <WeekdayBars s={s} locale={locale} height={120} />
      </Section>
      <Section title={t('Ritmo mes a mes', 'Pace month by month')}>
        <PaceLine agg={agg} locale={locale} W={INNER} H={140} />
      </Section>
    </CardFrame>,

    <CardFrame key="curiosos" title={t('Tu año en datos curiosos', 'Your year, fun facts')}>
      <FunTiles s={s} locale={locale} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <Section title={t('A qué hora sales', 'When you head out')}>
          <HourBars s={s} locale={locale} />
        </Section>
        <Section title={t('Desnivel', 'Elevation')}>
          <Everests s={s} locale={locale} height={84} compact />
        </Section>
      </div>
      {agg.cities.length > 0 && (
        <Section title={t('Dónde corriste', 'Where you ran')}>
          <Places cities={agg.cities} locale={locale} />
        </Section>
      )}
      <DistanceQuote s={s} locale={locale} />
    </CardFrame>,
  ];
}

/** Scales the fixed-size card to fit the screen. */
function useScale() {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => setScale(Math.min(document.documentElement.clientWidth / DESIGN_W, (window.innerHeight - 56) / DESIGN_H, 1.6));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return scale;
}

function Cards({ agg, locale, setLocale }: { agg: RunAggregate; locale: Locale; setLocale: (l: Locale) => void }) {
  const s = useMemo(() => deriveStats(agg), [agg]);
  const list = useMemo(() => cards(agg, s, locale), [agg, s, locale]);
  const [i, setI] = useState(0);
  const scale = useScale();
  const total = list.length;
  const end = i >= total;
  const go = useCallback((d: number) => setI((n) => Math.max(0, Math.min(total, n + d))), [total]);
  const touchX = useRef<number | null>(null);

  // Analytics: the story once per page load, each card once when it stays on screen for 1 s.
  const viewed = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (viewed.current) return; // Strict Mode runs effects twice in development
    viewed.current = new Set();
    track('cards_view', { card_count: total });
  }, [total]);
  const cardId = end ? null : String(list[i]?.key ?? '');
  useEffect(() => {
    if (!cardId) return;
    const timer = setTimeout(() => {
      if (!viewed.current || viewed.current.has(cardId) || document.visibilityState !== 'visible') return;
      viewed.current.add(cardId);
      track('card_view', { card_id: cardId });
      if (cardId === 'promo') track('promo_card_view', { promo_id: PROMO_ID });
    }, 1000);
    return () => clearTimeout(timer);
  }, [cardId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const t = (es: string, en: string) => L(es, en)(locale);
  return (
    <main style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, userSelect: 'none' }}>
      <div style={{ width: DESIGN_W * scale, display: 'flex', gap: 4, alignItems: 'center', padding: '0 8px' }}>
        {list.map((_, k) => (
          <button key={k} aria-label={`${t('Tarjeta', 'Card')} ${k + 1}`} onClick={() => setI(k)} style={{ flex: 1, height: 4, border: 0, padding: 0, borderRadius: 2, background: k <= i ? C.now : C.grid }} />
        ))}
        <button onClick={() => setLocale(locale === 'es' ? 'en' : 'es')} style={{ marginLeft: 8, background: 'none', border: `1px solid ${C.grid}`, color: C.text, fontSize: 11, padding: '2px 8px' }}>
          {locale === 'es' ? 'EN' : 'ES'}
        </button>
      </div>

      {end ? (
        <div className="wr-fade" style={{ width: DESIGN_W * scale, textAlign: 'center', padding: 24, display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
          <p style={{ fontSize: 28, fontWeight: 700, margin: 0 }}>{t('Ese fue tu 2026.', 'That was your 2026.')}</p>
          <p style={{ color: C.muted, margin: 0 }}>{t('Tu tarjeta para compartir viene en camino.', 'Your share card is on its way.')}</p>
          <button onClick={() => setI(0)} style={{ background: C.now, color: C.bg, border: 0, padding: '12px 20px', fontWeight: 700 }}>
            {t('Ver de nuevo', 'Watch again')}
          </button>
        </div>
      ) : (
        <div
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            go(e.clientX - r.left < r.width / 3 ? -1 : 1);
          }}
          onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
          onTouchEnd={(e) => {
            const x0 = touchX.current;
            const x1 = e.changedTouches[0]?.clientX;
            if (x0 != null && x1 != null && Math.abs(x1 - x0) > 40) {
              e.preventDefault();
              go(x1 < x0 ? 1 : -1);
            }
            touchX.current = null;
          }}
          style={{ width: DESIGN_W * scale, height: DESIGN_H * scale, cursor: 'pointer', boxShadow: '0 20px 60px rgba(0,0,0,0.4)' }}
        >
          <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: DESIGN_W, height: DESIGN_H }}>
            <div key={`${i}-${locale}`} className="wr-fade">{list[i]}</div>
          </div>
        </div>
      )}
    </main>
  );
}

class LoadError extends Error {
  constructor(public stage: Events['data_load_error']['stage']) {
    super('fetch');
  }
}

/** `data`: real loading progress, 0–1. */
type Phase = { kind: 'loading'; detail: string | null; data: number } | { kind: 'ready'; agg: RunAggregate } | { kind: 'error'; message: string };

export function Story({ demo, initialLocale }: { demo: boolean; initialLocale: Locale }) {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const [phase, setPhase] = useState<Phase>({ kind: 'loading', detail: null, data: 0.05 });

  const changeLocale = useCallback((l: Locale) => {
    track('language_change', { from: l === 'es' ? 'en' : 'es', to: l });
    document.cookie = `wr_lang=${l}; path=/; max-age=31536000; samesite=lax`;
    setLocale(l);
  }, []);

  // Load once per visit (React runs effects twice in development).
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    // Let every loader phrase play even when the data is ready sooner.
    const minimum = sleep(LOADER_PHRASES.es.length * PHRASE_MS);
    const es = initialLocale === 'es';
    const detail = (done: number, all: number) => (es ? `Revisando tus carreras largas: ${done} de ${all}` : `Checking your long runs: ${done} of ${all}`);

    const startedAt = performance.now();
    let loadedAt = startedAt;
    // Analytics get counts and timings only, never Strava objects or ids.
    const reportLoaded = (agg: RunAggregate, fromCache: boolean) => {
      loadedAt = performance.now();
      track('data_loaded', {
        activity_count: agg.runs,
        activity_bucket: activityBucket(agg.runs),
        load_time_ms: roundTo(loadedAt - startedAt, 100),
        from_cache: fromCache,
        has_heatmap: agg.heatmap !== null,
      });
    };
    const reportBestEfforts = (agg: RunAggregate, processed: number) =>
      track('best_efforts_ready', {
        processed_count: processed,
        efforts_found: Object.keys(agg.bestEfforts).length,
        wait_seconds: roundTo((performance.now() - loadedAt) / 1000, 10),
      });

    async function load(): Promise<RunAggregate> {
      if (demo) {
        const agg = demoAggregate();
        reportLoaded(agg, true);
        reportBestEfforts(agg, 0);
        return agg;
      }
      const get = async () => {
        const r = await fetch('/api/stats', { cache: 'no-store' });
        if (r.status === 401) throw new Error('auth');
        if (!r.ok) {
          const body = (await r.json().catch(() => null)) as { stage?: unknown } | null;
          throw new LoadError(body?.stage === 'rate_limit' || body?.stage === 'activities' ? body.stage : 'unknown');
        }
        return (await r.json()) as StatsData;
      };
      let data = await get();
      reportLoaded(data.aggregate, data.fromCache);
      let fetched = 0;
      // Real progress: first read 15%, long runs up to 95%, final rebuild 100%.
      const step = (done: number, all: number) => 0.15 + (0.8 * done) / all;
      setPhase({ kind: 'loading', detail: null, data: data.progress.total ? step(data.progress.done, data.progress.total) : 0.95 });
      // Best efforts need one request per long run; fetch them in short rounds.
      while (data.progress.done < data.progress.total) {
        setPhase({ kind: 'loading', detail: detail(data.progress.done, data.progress.total), data: step(data.progress.done, data.progress.total) });
        const r = await fetch('/api/stats/sync', { method: 'POST' });
        if (!r.ok) break;
        const sync = (await r.json()) as SyncResult;
        if (sync.waitUntil || sync.fetched === 0) break; // Strava limit: show what we have
        fetched += sync.fetched;
        data = { ...data, progress: sync.progress };
      }
      // Rebuild only when new best efforts arrived.
      if (fetched) {
        setPhase({ kind: 'loading', detail: null, data: 0.95 });
        data = await get();
      }
      // Only when every long run was checked (a Strava pause leaves them pending).
      if (data.progress.done >= data.progress.total) reportBestEfforts(data.aggregate, data.progress.done);
      return data.aggregate;
    }

    const loaded = load().then((agg) => {
      setPhase({ kind: 'loading', detail: null, data: 1 });
      return agg;
    });
    Promise.all([loaded, minimum])
      .then(([agg]) => setPhase({ kind: 'ready', agg }))
      .catch((e: Error) => {
        if (e.message === 'auth') {
          window.location.href = '/';
          return;
        }
        track('data_load_error', { stage: e instanceof LoadError ? e.stage : 'unknown' });
        setPhase({ kind: 'error', message: es ? 'Strava no respondió. Inténtalo otra vez en un momento.' : 'Strava did not respond. Try again in a moment.' });
      });
  }, [demo, initialLocale]);

  if (phase.kind === 'loading') return <Loader locale={locale} detail={phase.detail} data={phase.data} />;
  if (phase.kind === 'error') {
    return (
      <main style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
        <div>
          <p>{phase.message}</p>
          <a href="/">{locale === 'es' ? 'Volver' : 'Back'}</a>
        </div>
      </main>
    );
  }
  if (phase.agg.runs === 0) {
    return (
      <main style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
        <p style={{ fontSize: 22, maxWidth: 420 }}>
          {locale === 'es' ? 'No encontramos carreras en 2026 en tu Strava. ¡El 2027 es tuyo!' : 'We found no 2026 runs on your Strava. 2027 is yours!'}
        </p>
      </main>
    );
  }
  return <Cards agg={phase.agg} locale={locale} setLocale={changeLocale} />;
}
