import type { RunAggregate, WrappedStats } from '@werunners/core';

/** Synthetic edge cases for the share cards (spec fase 2 §6). Made-up numbers, never athlete data. */
export type FixtureId = 'base' | 'noHeatmap' | 'fiveDigits' | 'zeroMonth' | 'single';
export const FIXTURES: { id: FixtureId; label: string }[] = [
  { id: 'base', label: 'Datos cargados' },
  { id: 'noHeatmap', label: 'Sin heatmap' },
  { id: 'fiveDigits', label: 'Total de 5 dígitos' },
  { id: 'zeroMonth', label: 'Mes en 0' },
  { id: 'single', label: 'Una sola actividad' },
];

export function applyFixture(id: FixtureId, s: WrappedStats, agg: RunAggregate): { s: WrappedStats; heatmap: RunAggregate['heatmap'] } {
  switch (id) {
    case 'noHeatmap':
      return { s, heatmap: null };
    case 'fiveDigits':
      return { s: { ...s, meters: 10_231_400, monthlyMeters: s.monthlyMeters.map((m) => m * 8.3) }, heatmap: agg.heatmap };
    case 'zeroMonth': {
      const monthlyMeters = s.monthlyMeters.map((m, i) => (i === 3 || i === 9 ? 0 : m));
      return { s: { ...s, monthlyMeters }, heatmap: agg.heatmap };
    }
    case 'single':
      return {
        s: {
          ...s, runs: 1, meters: 8_000, movingSeconds: 2_640, paceSecondsPerKm: 330, daysRunning: 1,
          monthlyMeters: s.monthlyMeters.map((_, i) => (i === 5 ? 8_000 : 0)), longestRun: { meters: 8_000, date: '2026-06-14' },
        },
        heatmap: null,
      };
    default:
      return { s, heatmap: agg.heatmap };
  }
}
