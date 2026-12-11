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

export function Loader({ locale, detail }: { locale: Locale; detail?: string | null }) {
  const phrases = LOADER_PHRASES[locale];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, phrases.length - 1)), PHRASE_MS);
    return () => clearInterval(t);
  }, [phrases.length]);
  const pct = ((i + 1) / phrases.length) * 100;
  return (
    <div role="status" aria-live="polite" style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28, padding: 24, textAlign: 'center' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/werunners-logo-white.svg" alt="We Runners" width={64} className="wr-pulse" />
      <p key={i} className="wr-fade" style={{ fontSize: 26, fontWeight: 700, margin: 0, maxWidth: 420, minHeight: 68 }}>{phrases[i]}</p>
      <div style={{ width: 220, height: 4, background: C.track, borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ height: 4, width: `${pct}%`, background: C.now, transition: `width ${PHRASE_MS}ms linear` }} />
      </div>
      <p style={{ margin: 0, fontSize: 13, color: C.muted, minHeight: 18 }}>{detail ?? ''}</p>
    </div>
  );
}
