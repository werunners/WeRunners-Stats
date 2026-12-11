import type { BestEffortKey, BestEfforts, StravaActivityDetail } from './types.ts';

/** Strava best_efforts names → our keys. Matching ignores case, spaces and hyphens. */
const NAME_TO_KEY: Record<string, BestEffortKey> = {
  '5k': '5k',
  '10k': '10k',
  halfmarathon: 'half',
  marathon: 'marathon',
};

export const normalizeEffortName = (name: string) => name.toLowerCase().replace(/[\s_-]+/g, '');

export function effortKey(name: string): BestEffortKey | null {
  return NAME_TO_KEY[normalizeEffortName(name)] ?? null;
}

/**
 * Minimum elapsed_time per distance across every activity detail, with the
 * local date of that effort (spec §4, §6). Distances without data are absent.
 */
export function mergeBestEfforts(details: StravaActivityDetail[]): BestEfforts {
  const best: BestEfforts = {};
  for (const d of details) {
    for (const e of d.best_efforts ?? []) {
      const key = effortKey(e.name);
      if (!key || !(e.elapsed_time > 0)) continue;
      const current = best[key];
      if (!current || e.elapsed_time < current.seconds) {
        best[key] = { seconds: e.elapsed_time, date: (e.start_date_local || d.start_date_local).slice(0, 10) };
      }
    }
  }
  return best;
}

/** Every distinct effort name seen, for verifying names against real responses (spec §13). */
export function effortNames(details: StravaActivityDetail[]): string[] {
  const names = new Set<string>();
  for (const d of details) for (const e of d.best_efforts ?? []) names.add(e.name);
  return [...names];
}
