'use client';
/** Full-screen loader with rotating runner phrases (fixed templates, ES/EN). */
import { useEffect, useState } from 'react';
import type { Locale } from '@werunners/core';
import { C } from './charts';

export const LOADER_PHRASES: Record<Locale, string[]> = {
  es: [
    'Calentando motores…',
    'Contando cada zancada…',
    'Sumando tus kilómetros…',
    'Midiendo tus madrugadas…',
    'Subiendo otra vez todas tus cuestas…',
    'Buscando tu mejor 10K…',
    'Dibujando tus rutas…',
    'Comparando con tu yo de 2025…',
    'Estirando antes del final…',
    'Último kilómetro…',
  ],
  en: [
    'Warming up…',
    'Counting every stride…',
    'Adding up your miles…',
    'Measuring your early mornings…',
    'Climbing every hill again…',
    'Looking for your best 10K…',
    'Drawing your routes…',
    'Racing your 2025 self…',
    'Stretching before the finish…',
    'Last mile…',
  ],
};

/** Time each phrase stays on screen. */
export const PHRASE_MS = 1_400;

/**
 * The bar never runs ahead of the data: it shows the smaller of the phrase timer and the real
 * progress (`data`, 0–1). While data is still loading, the phrases loop instead of reaching
 * the last one ("Último kilómetro…").
 */
export function Loader({ locale, detail, data = 1 }: { locale: Locale; detail?: string | null; data?: number }) {
  const phrases = LOADER_PHRASES[locale];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => n + 1), PHRASE_MS);
    return () => clearInterval(t);
  }, []);
  const n = phrases.length;
  const ready = data >= 1;
  const shown = ready ? Math.min(i, n - 1) : i < n - 1 ? i : 1 + ((i - 1) % (n - 2));
  const timePct = (Math.min(i + 1, n) / n) * 100;
  const pct = Math.min(timePct, data * 100);
  return (
    <div role="status" aria-live="polite" style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28, padding: 24, textAlign: 'center' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/werunners-logo-white.svg" alt="We Runners" width={64} className="wr-pulse" />
      <p key={ready ? shown : i} className="wr-fade" style={{ fontSize: 26, fontWeight: 700, margin: 0, maxWidth: 420, minHeight: 68 }}>{phrases[shown]}</p>
      <div style={{ width: 220, height: 4, background: C.track, borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ height: 4, width: `${pct}%`, background: C.now, transition: `width ${PHRASE_MS}ms linear` }} />
      </div>
      <p style={{ margin: 0, fontSize: 13, color: C.muted, minHeight: 18 }}>{detail ?? ''}</p>
    </div>
  );
}
