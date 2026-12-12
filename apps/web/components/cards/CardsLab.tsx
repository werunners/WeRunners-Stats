'use client';
/** Debug-only lab: the 4 share cards × ES/EN with the session's data or the demo, plus edge-case fixtures. */
import { useEffect, useMemo, useState } from 'react';
import { cardNumbers, deriveStats, type Locale, type RunAggregate } from '@werunners/core';
import { demoAggregate } from '@/lib/demoData';
import { CARDS } from './ShareCards';
import { CARD_SIZE } from './parts';
import { FIXTURES, applyFixture, type FixtureId } from './fixtures';
import { cardBlob, cardFileName, downloadBlob } from './exportCard';

const PREVIEW_W = 360;

export function CardsLab() {
  const [agg, setAgg] = useState<RunAggregate | null>(null);
  const [demo, setDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locale, setLocale] = useState<Locale>('es');
  const [fixture, setFixture] = useState<FixtureId>('base');

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('demo') === '1') {
      setDemo(true);
      setAgg(demoAggregate());
      return;
    }
    void fetch('/api/debug/data', { cache: 'no-store' }).then(async (r) =>
      r.ok ? setAgg(((await r.json()) as { aggregate: RunAggregate }).aggregate) : setError(r.status === 401 ? 'No hay sesión de Strava.' : `Error ${r.status}`),
    );
  }, []);

  const view = useMemo(() => {
    if (!agg) return null;
    const { s, heatmap } = applyFixture(fixture, deriveStats(agg), agg);
    return { n: cardNumbers(s, locale), heatmap, runs: s.runs };
  }, [agg, fixture, locale]);

  if (error) return <main style={{ padding: 40 }}>{error} <a href="/">Conectar</a> · <a href="?demo=1">Ver con datos de ejemplo</a></main>;
  if (!view) return <main style={{ padding: 40 }}>Cargando…</main>;

  const pill = (active: boolean) => ({ padding: '8px 14px', border: '1px solid #2A5090', background: active ? '#63F807' : 'transparent', color: active ? '#0A1E41' : '#FDF9F9', fontWeight: 700, cursor: 'pointer' });
  return (
    <main style={{ padding: '32px 24px 80px', maxWidth: 1600, margin: '0 auto' }}>
      <h1 style={{ margin: 0 }}>Tarjetas para compartir {demo && <small style={{ fontSize: 14, opacity: 0.7 }}>(datos de ejemplo)</small>}</h1>
      <p style={{ margin: '4px 0 20px', opacity: 0.75 }}>4 diseños × ES/EN. Vista previa escalada; el PNG sale al tamaño exacto. <a href="/debug">← /debug</a></p>
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginBottom: 24 }}>
        <div style={{ display: 'flex' }}>
          {(['es', 'en'] as const).map((l) => (
            <button key={l} style={pill(locale === l)} onClick={() => setLocale(l)}>{l === 'es' ? 'ES · km' : 'EN · mi'}</button>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap' }}>
          {FIXTURES.map((f) => (
            <button key={f.id} style={pill(fixture === f.id)} onClick={() => setFixture(f.id)}>{f.label}</button>
          ))}
        </div>
      </div>
      {view.runs === 0 ? (
        <p>{locale === 'es' ? 'Aún no hay actividades de running en 2026.' : 'No running activities in 2026 yet.'}</p>
      ) : (
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          {CARDS.map(({ id, Component }) => {
            const { w, h } = CARD_SIZE[id];
            const k = (w > h ? PREVIEW_W * 1.6 : PREVIEW_W) / w;
            return (
              <figure key={id} style={{ margin: 0 }}>
                <div style={{ width: w * k, height: h * k, overflow: 'hidden', boxShadow: '0 8px 24px rgba(0,0,0,0.35)' }}>
                  <div style={{ transform: `scale(${k})`, transformOrigin: '0 0', width: w, height: h }}>
                    <Component n={view.n} locale={locale} heatmap={view.heatmap} />
                  </div>
                </div>
                <figcaption style={{ marginTop: 8, fontSize: 13, display: 'flex', gap: 12, alignItems: 'center' }}>
                  <span style={{ opacity: 0.8 }}>{id} · {w}×{h}</span>
                  <button style={pill(false)} onClick={async (e) => {
                    const node = (e.currentTarget.closest('figure')!.querySelector('[data-card]') as HTMLElement);
                    downloadBlob(await cardBlob(node, id), cardFileName(id, locale));
                  }}>Descargar PNG</button>
                </figcaption>
              </figure>
            );
          })}
        </div>
      )}
    </main>
  );
}
