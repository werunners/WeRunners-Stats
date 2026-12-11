'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { deriveStats, encodeAggregate, format, type Formatted } from '@werunners/core';
import type { DebugData, SyncResult } from '@/lib/stats';
import type { RateState } from '@/lib/strava';
import { HourWeekdayGrid, YearGrid } from './Grids';
import { downloadHeatmap, HeatmapCanvas } from './HeatmapCanvas';

const box: React.CSSProperties = { background: 'rgba(253,249,249,0.06)', border: '1px solid rgba(194,194,194,0.25)', padding: 20, margin: '0 0 20px' };
const h2: React.CSSProperties = { fontSize: 18, margin: '0 0 12px' };
const btn: React.CSSProperties = { background: 'var(--off-white)', color: 'var(--navy-deep)', border: 0, padding: '8px 14px', fontWeight: 700 };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const bytes = (n: number) => `${n.toLocaleString('es-MX')} B (${(n / 1024).toFixed(1)} KB)`;
const time = (ms: number) => new Date(ms).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });

function RateLine({ label, w }: { label: string; w: RateState['overall'] }) {
  if (!w) return <li>{label}: sin datos todavía</li>;
  return <li>{label}: 15 min {w.short.usage} / {w.short.limit} · día {w.daily.usage} / {w.daily.limit}</li>;
}

function Metrics({ es, en }: { es: Formatted; en: Formatted }) {
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
      <thead>
        <tr style={{ textAlign: 'left' }}>
          <th style={{ padding: 6 }}>ES (km)</th><th style={{ padding: 6 }} /><th style={{ padding: 6 }}>EN (mi)</th><th style={{ padding: 6 }} />
        </tr>
      </thead>
      <tbody>
        {es.rows.map((r, i) => {
          const e = en.rows[i]!;
          const cell = (v: string | null, note?: string) => (
            <td style={{ padding: 6, verticalAlign: 'top' }}>
              <strong style={{ color: v === null ? 'var(--line)' : 'var(--neon)' }}>{v ?? '(no se imprime)'}</strong>
              {note && <div style={{ fontSize: 12, opacity: 0.7 }}>{note}</div>}
            </td>
          );
          return (
            <tr key={r.key} style={{ borderTop: '1px solid rgba(194,194,194,0.2)' }}>
              <td style={{ padding: 6, verticalAlign: 'top' }}>{r.label}</td>
              {cell(r.value, r.note)}
              <td style={{ padding: 6, verticalAlign: 'top' }}>{e.label}</td>
              {cell(e.value, e.note)}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function Debug() {
  const [data, setData] = useState<DebugData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sync, setSync] = useState<SyncResult | null>(null);
  const [sizes, setSizes] = useState<{ json: number; jsonNoHeat: number; enc: number; encNoHeat: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const syncing = useRef(false);

  const load = useCallback(async (refresh = false) => {
    setError(null);
    const res = await fetch(`/api/debug/data${refresh ? '?refresh=1' : ''}`, { cache: 'no-store' });
    const body = await res.json();
    if (!res.ok) {
      setError(res.status === 401 ? 'not-connected' : body.error ?? `Error ${res.status}`);
      return null;
    }
    setData(body as DebugData);
    return body as DebugData;
  }, []);

  const runSync = useCallback(async () => {
    if (syncing.current) return;
    syncing.current = true;
    try {
      for (;;) {
        const res = await fetch('/api/debug/sync', { method: 'POST' });
        const body = await res.json();
        if (!res.ok) {
          if (body.waitUntil) {
            setSync((s) => (s ? { ...s, waitUntil: body.waitUntil } : s));
            await sleep(Math.max(0, body.waitUntil - Date.now()) + 5_000);
            continue;
          }
          setError(body.error ?? `Error ${res.status}`);
          return;
        }
        const r = body as SyncResult;
        setSync(r);
        if (r.fetched) await load();
        if (r.progress.done >= r.progress.total) return;
        if (r.waitUntil) await sleep(Math.max(0, r.waitUntil - Date.now()) + 5_000);
      }
    } finally {
      syncing.current = false;
    }
  }, [load]);

  useEffect(() => {
    void load().then((d) => {
      if (d && d.progress.done < d.progress.total) void runSync();
    });
  }, [load, runSync]);

  const agg = data?.aggregate;
  const stats = useMemo(() => (agg ? deriveStats(agg) : null), [agg]);
  const es = useMemo(() => (stats ? format(stats, 'es') : null), [stats]);
  const en = useMemo(() => (stats ? format(stats, 'en') : null), [stats]);

  useEffect(() => {
    if (!agg) return;
    const noHeat = { ...agg, heatmap: null };
    const len = (o: unknown) => new TextEncoder().encode(JSON.stringify(o)).length;
    void Promise.all([encodeAggregate(agg), encodeAggregate(noHeat)]).then(([a, b]) =>
      setSizes({ json: len(agg), jsonNoHeat: len(noHeat), enc: a.length, encNoHeat: b.length }));
  }, [agg]);

  if (error === 'not-connected') {
    return (
      <main style={{ padding: 40 }}>
        <p>No hay sesión de Strava. <a href="/">Conectar</a></p>
      </main>
    );
  }

  const progress = sync?.progress ?? data?.progress;
  const rate = sync?.rate ?? data?.rate;
  const waitUntil = sync?.waitUntil && sync.waitUntil > Date.now() ? sync.waitUntil : null;

  return (
    <main style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px 80px' }}>
      <h1 style={{ margin: '0 0 4px' }}>We Runners · 2026 Stats</h1>
      <p style={{ margin: '0 0 24px', opacity: 0.7 }}>Depuración (solo desarrollo) · <a href="/debug/graficas">Opciones gráficas →</a></p>
      {error && <p role="alert" style={{ ...box, borderColor: '#ff6b6b' }}>{error}</p>}
      {!data && !error && <p>Trayendo tus actividades de Strava…</p>}

      {data && agg && stats && es && en && (
        <>
          <section style={box}>
            <h2 style={h2}>Conexión</h2>
            <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>
              <li>Atleta: {data.athlete.username ? `@${data.athlete.username}` : '(sin handle)'} · id {data.athlete.id}</li>
              <li>Scope: {data.scope}</li>
              {rate && <><RateLine label="Requests (total)" w={rate.overall} /><RateLine label="Requests (lectura)" w={rate.read} /></>}
              {progress && (
                <li>
                  Mejores tiempos: {progress.done} de {progress.total} actividades
                  {progress.done < progress.total && (waitUntil ? ` · en pausa por límite de Strava, sigue a las ${time(waitUntil)}` : ' · calculando…')}
                </li>
              )}
            </ul>
            <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
              <button style={btn} onClick={() => void load(true).then(() => runSync())}>Volver a traer de Strava</button>
              <form action="/api/strava/disconnect" method="post"><button style={{ ...btn, background: 'transparent', color: 'var(--off-white)', border: '1px solid var(--line)' }}>Desconectar</button></form>
            </div>
          </section>

          <section style={box}>
            <h2 style={h2}>Para comparar con Strava y cerrar §13</h2>
            <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>
              <li>Actividades en la ventana por tipo: {Object.entries(data.checks.bySportType).map(([k, v]) => `${k} ${v}`).join(' · ')}</li>
              <li>Running de 2026 (hora local): {agg.runs} actividades, {(agg.meters / 1000).toFixed(2)} km</li>
              <li>Running por año en la ventana (hora local): {Object.entries(data.checks.runsByYear).map(([y, v]) => `${y}: ${v}`).join(' · ')}{agg.previous && ` · 2025 comparado: ${agg.previous.runs} actividades, ${(agg.previous.meters / 1000).toFixed(2)} km`}</li>
              <li>Manuales: {data.checks.manual} · con polyline: {data.checks.withPolyline} · con start_latlng: {data.checks.withStart}</li>
              <li>Polylines que empiezan a ≤ 50 m de start_latlng: {data.checks.polylineStartsAtStart} de {data.checks.withPolyline} (si tienes zonas de privacidad y casi todas coinciden, la polyline no las recorta)</li>
              <li>Nombres de best_efforts vistos: {data.checks.effortNames.join(', ') || '(todavía ninguno)'}</li>
            </ul>
          </section>

          <section style={box}>
            <h2 style={h2}>Métricas (orden de la spec)</h2>
            <Metrics es={es} en={en} />
          </section>

          <section style={box}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
              <h2 style={h2}>{es.grids.when.title} / {en.grids.when.title}</h2>
              <span>{es.grids.when.peak ?? '—'} · {en.grids.when.peak ?? '—'}</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <HourWeekdayGrid levels={stats.grids.hourWeekday.levels} values={stats.grids.hourWeekday.values} weekdays={es.grids.when.weekdays} hours={es.grids.when.hours} />
            </div>
          </section>

          <section style={box}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
              <h2 style={h2}>{es.grids.year.title} / {en.grids.year.title}</h2>
              <span>{es.grids.year.peak ?? '—'} · {en.grids.year.peak ?? '—'}</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <YearGrid levels={stats.grids.year.levels} values={stats.grids.year.values} lead={stats.grids.year.lead} year={stats.year} />
            </div>
          </section>

          <section style={box}>
            <h2 style={h2}>Tu mapa de calor / Your heatmap</h2>
            {agg.heatmap ? (
              <>
                <HeatmapCanvas heatmap={agg.heatmap} />
                <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
                  {[2048, 4096].map((px) => (
                    <button key={px} style={btn} onClick={() => downloadHeatmap(agg.heatmap!, px)}>Descargar PNG {px} px</button>
                  ))}
                </div>
              </>
            ) : <p>Sin recorridos con GPS: la tarjeta usaría el fondo alterno.</p>}
          </section>

          <section style={box}>
            <h2 style={h2}>Tamaño del payload</h2>
            {sizes ? (
              <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>
                <li>JSON: {bytes(sizes.json)} · sin heatmap {bytes(sizes.jsonNoHeat)}</li>
                <li>encodeAggregate (deflate + base64url): {bytes(sizes.enc)} · sin heatmap {bytes(sizes.encNoHeat)}</li>
              </ul>
            ) : <p>Calculando…</p>}
          </section>

          <section style={box}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <h2 style={h2}>RunAggregate (JSON)</h2>
              <button style={btn} onClick={() => void navigator.clipboard.writeText(JSON.stringify(agg, null, 2)).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}>
                {copied ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            <pre style={{ maxHeight: 360, overflow: 'auto', fontSize: 11, background: 'rgba(0,0,0,0.25)', padding: 12, margin: 0 }}>
              {JSON.stringify({ ...agg, heatmap: agg.heatmap && { ...agg.heatmap, cells: `${agg.heatmap.cells.slice(0, 60)}… (${agg.heatmap.cells.length} chars)` } }, null, 2)}
            </pre>
          </section>
        </>
      )}
    </main>
  );
}
