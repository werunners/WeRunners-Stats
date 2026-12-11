import type { Comparison, RunAggregate, TimeSlot, WrappedStats } from './types.ts';
import { isoFromDayOfYear } from './time.ts';

export const EVEREST_METERS = 8_849;

/** Monday-first padding so Jan 1 lands on its weekday row. */
export function leadingBlanks(year: number): number {
  return (new Date(Date.UTC(year, 0, 1)).getUTCDay() + 6) % 7;
}

export function timeSlot(hour: number): TimeSlot {
  if (hour >= 4 && hour < 7) return 'earlyMorning';
  if (hour >= 7 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 15) return 'midday';
  if (hour >= 15 && hour < 20) return 'afternoon';
  return 'night';
}

/**
 * 0 = empty, 1–4 = quartiles of the non-zero cells (spec §8), so one huge day
 * does not wash out the rest.
 */
export function quantileLevels(values: number[]): number[] {
  const positive = values.filter((v) => v > 0).sort((a, b) => a - b);
  if (!positive.length) return values.map(() => 0);
  const at = (q: number) => positive[Math.min(positive.length - 1, Math.floor(positive.length * q))]!;
  const [t1, t2, t3] = [at(0.25), at(0.5), at(0.75)];
  return values.map((v) => (v <= 0 ? 0 : v <= t1 ? 1 : v <= t2 ? 2 : v <= t3 ? 3 : 4));
}

function argmax(values: number[]): { index: number; value: number } | null {
  let best: { index: number; value: number } | null = null;
  for (let index = 0; index < values.length; index++) {
    const value = values[index]!;
    if (value > 0 && (!best || value > best.value)) best = { index, value };
  }
  return best;
}

/** Longest run of consecutive truthy entries, with its first and last index. */
function longestRun(flags: boolean[]): { length: number; start: number; end: number } | null {
  let best: { length: number; start: number; end: number } | null = null;
  let start = -1;
  for (let i = 0; i < flags.length; i++) {
    if (!flags[i]) {
      start = -1;
      continue;
    }
    if (start < 0) start = i;
    const length = i - start + 1;
    if (!best || length > best.length) best = { length, start, end: i };
  }
  return best;
}

const compare = (current: number, previous: number): Comparison => ({ current, previous, change: previous > 0 ? current / previous - 1 : null });
const pace = (meters: number, seconds: number) => (meters > 0 ? seconds / (meters / 1000) : null);
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

export function deriveStats(agg: RunAggregate): WrappedStats {
  const { year } = agg;
  const days = agg.dailyRuns.length;
  const lead = leadingBlanks(year);
  const iso = (doy: number) => isoFromDayOfYear(year, doy);
  const monthOf = (doy: number) => Number(iso(doy).slice(5, 7)) - 1;

  const monthlyRuns = new Array<number>(12).fill(0);
  const monthlyMeters = new Array<number>(12).fill(0);
  agg.dailyRuns.forEach((runs, doy) => {
    monthlyRuns[monthOf(doy)]! += runs;
    monthlyMeters[monthOf(doy)]! += agg.dailyMeters[doy] ?? 0;
  });

  // Week columns, Monday-first; column 0 holds Jan 1.
  const weekCount = Math.ceil((lead + days) / 7);
  const weekMeters = new Array<number>(weekCount).fill(0);
  const weekActive = new Array<boolean>(weekCount).fill(false);
  agg.dailyRuns.forEach((runs, doy) => {
    const col = Math.floor((doy + lead) / 7);
    weekMeters[col]! += agg.dailyMeters[doy] ?? 0;
    if (runs > 0) weekActive[col] = true;
  });
  const weekStart = (col: number) => Math.max(0, col * 7 - lead);
  const weekEnd = (col: number) => Math.min(days - 1, col * 7 - lead + 6);

  const activeDays = agg.dailyRuns.map((r) => r > 0);
  const dayRun = longestRun(activeDays);
  const weekRun = longestRun(weekActive);
  const bestWeekCol = argmax(weekMeters);
  const bestMonth = argmax(monthlyMeters);
  const mostRunsMonth = argmax(monthlyRuns);

  let longestBreak: WrappedStats['longestBreak'] = null;
  let prev = -1;
  for (let doy = 0; doy < days; doy++) {
    if (!activeDays[doy]) continue;
    const gap = doy - prev - 1;
    if (prev >= 0 && gap > 0 && (!longestBreak || gap > longestBreak.days)) {
      longestBreak = { days: gap, start: iso(prev + 1), end: iso(doy - 1) };
    }
    prev = doy;
  }

  const slotRuns = new Map<TimeSlot, number>();
  let peak: WrappedStats['peak'] = null;
  for (let weekday = 0; weekday < 7; weekday++) {
    for (let hour = 0; hour < 24; hour++) {
      const runs = agg.hourWeekday[weekday]?.[hour] ?? 0;
      slotRuns.set(timeSlot(hour), (slotRuns.get(timeSlot(hour)) ?? 0) + runs);
      if (runs > 0 && (!peak || runs > peak.runs)) peak = { weekday, hour, runs };
    }
  }
  let favoriteSlot: WrappedStats['favoriteSlot'] = null;
  for (const [slot, runs] of slotRuns) if (runs > 0 && (!favoriteSlot || runs > favoriteSlot.runs)) favoriteSlot = { slot, runs };
  const weekday = argmax(agg.hourWeekday.map(sum));

  const early = pace(sum(agg.monthlyPaceMeters.slice(0, 3)), sum(agg.monthlyPaceSeconds.slice(0, 3)));
  const late = pace(sum(agg.monthlyPaceMeters.slice(9)), sum(agg.monthlyPaceSeconds.slice(9)));

  return {
    year,
    runs: agg.runs,
    meters: agg.meters,
    movingSeconds: agg.movingSeconds,
    elevationMeters: agg.elevationMeters,
    everests: agg.elevationMeters / EVEREST_METERS,
    paceSecondsPerKm: pace(agg.paceMeters, agg.paceSeconds),
    daysRunning: activeDays.filter(Boolean).length,
    dayStreak: dayRun && { days: dayRun.length, start: iso(dayRun.start), end: iso(dayRun.end) },
    weekStreak: weekRun && { weeks: weekRun.length, start: iso(weekStart(weekRun.start)), end: iso(weekEnd(weekRun.end)) },
    bestMonth: bestMonth && { month: bestMonth.index, meters: bestMonth.value },
    mostRunsMonth: mostRunsMonth && { month: mostRunsMonth.index, runs: mostRunsMonth.value },
    bestWeek: bestWeekCol && { start: iso(weekStart(bestWeekCol.index)), end: iso(weekEnd(bestWeekCol.index)), meters: bestWeekCol.value },
    monthlyRuns,
    monthlyMeters,
    longestRun: agg.longestRun,
    paceTrend: early !== null && late !== null ? { early, late, delta: early - late } : null,
    distanceBuckets: agg.distanceBuckets,
    favoriteSlot,
    favoriteWeekday: weekday && { weekday: weekday.index, runs: weekday.value },
    peak,
    stoppedSeconds: Math.max(0, agg.elapsedSeconds - agg.movingSeconds),
    steps: agg.cadence.runs ? { steps: agg.cadence.steps, runs: agg.cadence.runs } : null,
    kudos: agg.kudos,
    startCells: agg.startCells,
    longestBreak,
    prs: agg.prs,
    races: agg.races,
    firstRun: agg.firstRun,
    lastRun: agg.lastRun,
    bestEfforts: agg.bestEfforts,
    bestEffortsSource: agg.bestEffortsSource,
    comparison: agg.previous && {
      year: agg.previous.year,
      runs: compare(agg.runs, agg.previous.runs),
      meters: compare(agg.meters, agg.previous.meters),
      movingSeconds: compare(agg.movingSeconds, agg.previous.movingSeconds),
      days: compare(activeDays.filter(Boolean).length, agg.previous.days),
      pace: { current: pace(agg.paceMeters, agg.paceSeconds), previous: pace(agg.previous.paceMeters, agg.previous.paceSeconds) },
    },
    grids: {
      hourWeekday: {
        values: agg.hourWeekday,
        levels: (() => {
          const flat = quantileLevels(agg.hourWeekday.flat());
          return agg.hourWeekday.map((_, d) => flat.slice(d * 24, d * 24 + 24));
        })(),
      },
      year: { values: agg.dailyMeters, levels: quantileLevels(agg.dailyMeters), lead },
    },
  };
}
