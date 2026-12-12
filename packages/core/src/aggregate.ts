import type { BestEfforts, PreviousYear, RunAggregate, StravaActivity } from './types.ts';
import { daysInYear, localParts } from './time.ts';
import { buildHeatmap, type HeatmapOptions } from './heatmap.ts';
import { tallyCities, type Place } from './places.ts';

export const STATS_YEAR = 2026;
export const PREVIOUS_YEAR = 2025;
export const RUN_SPORT_TYPES: ReadonlySet<string> = new Set(['Run', 'TrailRun', 'VirtualRun']);
/** Upper bounds (meters) of distanceBuckets; the last bucket is open. Spec §9. */
export const DISTANCE_BUCKETS = [5_000, 10_000, 21_100, 42_200] as const;

export function emptyAggregate(): RunAggregate {
  const days = daysInYear(STATS_YEAR);
  return {
    schema: 1,
    year: STATS_YEAR,
    runs: 0,
    meters: 0,
    movingSeconds: 0,
    elapsedSeconds: 0,
    elevationMeters: 0,
    dailyRuns: new Array<number>(days).fill(0),
    dailyMeters: new Array<number>(days).fill(0),
    hourWeekday: Array.from({ length: 7 }, () => new Array<number>(24).fill(0)),
    byType: { road: 0, trail: 0, treadmill: 0 },
    distanceBuckets: [0, 0, 0, 0, 0],
    races: 0,
    prs: 0,
    kudos: 0,
    paceMeters: 0,
    paceSeconds: 0,
    monthlyPaceMeters: new Array<number>(12).fill(0),
    monthlyPaceSeconds: new Array<number>(12).fill(0),
    longestRun: null,
    firstRun: null,
    lastRun: null,
    cadence: { steps: 0, runs: 0 },
    startCells: 0,
    bestEfforts: {},
    bestEffortsSource: 'pending',
    heatmap: null,
    cities: [],
    previous: null,
  };
}

/**
 * start_date_local is the athlete's wall clock with a fake "Z" suffix, so it is
 * read as UTC to get the local day and hour (spec §2, §11).
 */
export function localStart(activity: Pick<StravaActivity, 'start_date_local'>) {
  const d = new Date(activity.start_date_local);
  return Number.isNaN(d.getTime()) ? null : localParts(d, 'UTC');
}

/** Run, TrailRun or VirtualRun that started in STATS_YEAR, local time. */
export function isYearRun(a: StravaActivity): boolean {
  return RUN_SPORT_TYPES.has(a.sport_type) && localStart(a)?.year === STATS_YEAR;
}

/** Activities whose detail can hold a 5K best effort (spec §6). */
export function needsDetail(a: StravaActivity): boolean {
  return isYearRun(a) && a.distance >= 4_900 && !a.manual;
}

const num = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export interface BuildOptions {
  bestEfforts?: BestEfforts;
  /** 'pending' while details are still being fetched. */
  bestEffortsSource?: RunAggregate['bestEffortsSource'];
  heatmap?: HeatmapOptions | false;
  /** Start point → city (see places.ts). Without it, no cities are counted. */
  cityAt?: (lat: number, lon: number) => Place | null;
}

/** Full-year 2025 totals; 2026 is compared as it stands (decided Dec 11, 2026). */
export function previousYear(activities: StravaActivity[]): PreviousYear | null {
  const prev: PreviousYear = { year: PREVIOUS_YEAR, runs: 0, meters: 0, movingSeconds: 0, days: 0, paceMeters: 0, paceSeconds: 0, monthlyMeters: new Array<number>(12).fill(0) };
  const days = new Set<string>();
  for (const a of activities) {
    if (!RUN_SPORT_TYPES.has(a.sport_type)) continue;
    const t = localStart(a);
    if (!t || t.year !== PREVIOUS_YEAR) continue;
    prev.runs++;
    prev.meters += num(a.distance);
    prev.movingSeconds += num(a.moving_time);
    prev.monthlyMeters[Number(t.isoDate.slice(5, 7)) - 1]! += num(a.distance);
    days.add(t.isoDate);
    if (!a.manual && a.distance > 0 && a.moving_time > 0) {
      prev.paceMeters += a.distance;
      prev.paceSeconds += a.moving_time;
    }
  }
  if (!prev.runs) return null;
  prev.days = days.size;
  prev.meters = Math.round(prev.meters);
  prev.paceMeters = Math.round(prev.paceMeters);
  prev.monthlyMeters = prev.monthlyMeters.map(Math.round);
  return prev;
}

export function buildAggregate(
  activities: StravaActivity[],
  opts: BuildOptions = {},
): RunAggregate {
  const agg = emptyAggregate();
  const starts = new Set<string>();
  const visits: { place: Place; month: number }[] = [];

  const runs = activities.filter(isYearRun).sort((a, b) => a.start_date_local.localeCompare(b.start_date_local));
  for (const a of runs) {
    const t = localStart(a)!;
    const meters = num(a.distance);
    const manual = !!a.manual;
    const month = Number(t.isoDate.slice(5, 7)) - 1;

    agg.runs++;
    agg.meters += meters;
    agg.movingSeconds += num(a.moving_time);
    agg.elapsedSeconds += num(a.elapsed_time);
    agg.elevationMeters += num(a.total_elevation_gain);
    agg.dailyRuns[t.dayOfYear]!++;
    agg.dailyMeters[t.dayOfYear] = Math.round(agg.dailyMeters[t.dayOfYear]! + meters);

    if (a.sport_type === 'TrailRun') agg.byType.trail += meters;
    else if (a.sport_type === 'VirtualRun' || a.trainer) agg.byType.treadmill += meters;
    else agg.byType.road += meters;

    const bucket = DISTANCE_BUCKETS.findIndex((limit) => meters < limit);
    agg.distanceBuckets[bucket < 0 ? DISTANCE_BUCKETS.length : bucket]!++;

    if (a.workout_type === 1) agg.races++;
    agg.prs += num(a.pr_count);
    agg.kudos += num(a.kudos_count);

    if (!agg.longestRun || meters > agg.longestRun.meters) agg.longestRun = { meters, date: t.isoDate };
    agg.firstRun ??= t.isoDate;
    agg.lastRun = t.isoDate;

    // Manual entries count for distance, runs and days only (spec §11).
    if (manual) continue;
    agg.hourWeekday[t.weekday]![t.hour]!++;
    if (meters > 0 && a.moving_time > 0) {
      agg.paceMeters += meters;
      agg.paceSeconds += a.moving_time;
      agg.monthlyPaceMeters[month]! += meters;
      agg.monthlyPaceSeconds[month]! += a.moving_time;
    }
    if (num(a.average_cadence) > 0) {
      agg.cadence.steps += Math.round(a.average_cadence! * 2 * (a.moving_time / 60));
      agg.cadence.runs++;
    }
    const s = a.start_latlng;
    if (s && s.length === 2) {
      starts.add(`${Math.round(s[0]! * 100)}:${Math.round(s[1]! * 100)}`);
      const place = opts.cityAt?.(s[0]!, s[1]!);
      if (place) visits.push({ place, month });
    }
  }

  // Whole meters: enough precision and a smaller payload.
  agg.meters = Math.round(agg.meters);
  agg.paceMeters = Math.round(agg.paceMeters);
  agg.byType = { road: Math.round(agg.byType.road), trail: Math.round(agg.byType.trail), treadmill: Math.round(agg.byType.treadmill) };
  agg.monthlyPaceMeters = agg.monthlyPaceMeters.map(Math.round);
  if (agg.longestRun) agg.longestRun.meters = Math.round(agg.longestRun.meters);
  agg.startCells = starts.size;
  agg.cities = tallyCities(visits);

  agg.previous = previousYear(activities);

  agg.bestEfforts = opts.bestEfforts ?? {};
  agg.bestEffortsSource = opts.bestEffortsSource ?? 'pending';

  if (opts.heatmap !== false) {
    agg.heatmap = buildHeatmap(
      runs
        .filter((a) => !a.manual && a.map?.summary_polyline)
        .map((a) => ({ polyline: a.map!.summary_polyline!, start: a.start_latlng, meters: num(a.distance) })),
      opts.heatmap,
    );
  }
  return agg;
}
