import 'server-only';
import {
  buildAggregate, decodePolyline, effortNames, haversineKm, isYearRun, mergeBestEfforts, needsDetail,
  RUN_SPORT_TYPES, type RunAggregate, type StravaActivity, type StravaActivityDetail,
} from '@werunners/core';
import { cityAt } from './places';
import type { Session } from './session';
import {
  fetchDetail, getAthlete, getCachedDetail, listActivities, pauseUntil, rateState, StravaError,
  type RateState,
} from './strava';

export interface Progress {
  done: number;
  total: number;
}

/** Everything /debug shows. No names, descriptions or coordinates. */
export interface DebugData {
  athlete: { id: number; username: string | null };
  scope: string;
  rate: RateState;
  progress: Progress;
  aggregate: RunAggregate;
  checks: {
    /** All activities in the window, by sport_type (before filtering). */
    bySportType: Record<string, number>;
    /** Run-type activities in the window by local year (2025 feeds the comparison). */
    runsByYear: Record<string, number>;
    manual: number;
    withPolyline: number;
    withStart: number;
    /** Routes whose first polyline point is within 50 m of start_latlng (privacy zones check, spec §5). */
    polylineStartsAtStart: number;
    effortNames: string[];
  };
}

async function cachedDetails(athleteId: number, runs: StravaActivity[]) {
  const eligible = runs.filter(needsDetail);
  const details: StravaActivityDetail[] = [];
  const pending: number[] = [];
  for (const a of eligible) {
    const d = await getCachedDetail(athleteId, a.id);
    if (d) details.push(d);
    else pending.push(a.id);
  }
  return { eligible, details, pending };
}

export async function loadDebugData(session: Session, refresh: boolean): Promise<DebugData> {
  const athlete = await getAthlete(session, refresh);
  const { activities } = await listActivities(session, refresh);
  const runs = activities.filter(isYearRun);
  const { eligible, details, pending } = await cachedDetails(session.athleteId, runs);

  const aggregate = buildAggregate(activities, {
    bestEfforts: mergeBestEfforts(details),
    bestEffortsSource: pending.length ? 'pending' : 'api',
    cityAt: await cityAt(),
  });

  const bySportType: Record<string, number> = {};
  for (const a of activities) bySportType[a.sport_type] = (bySportType[a.sport_type] ?? 0) + 1;
  let polylineStartsAtStart = 0;
  let withPolyline = 0;
  let withStart = 0;
  for (const a of runs) {
    const s = a.start_latlng;
    const hasStart = !!s && s.length === 2;
    if (hasStart) withStart++;
    const poly = a.map?.summary_polyline;
    if (!poly) continue;
    withPolyline++;
    const first = decodePolyline(poly)[0];
    if (first && hasStart && haversineKm(first, [s[0]!, s[1]!]) <= 0.05) polylineStartsAtStart++;
  }

  return {
    athlete: {
      id: athlete.id,
      username: athlete.username ?? null,
    },
    scope: session.scope,
    rate: await rateState(),
    progress: { done: eligible.length - pending.length, total: eligible.length },
    aggregate,
    checks: {
      bySportType,
      runsByYear: activities.filter((a) => RUN_SPORT_TYPES.has(a.sport_type)).reduce<Record<string, number>>((acc, a) => {
        const y = a.start_date_local.slice(0, 4);
        acc[y] = (acc[y] ?? 0) + 1;
        return acc;
      }, {}),
      manual: runs.filter((a) => a.manual).length,
      withPolyline,
      withStart,
      polylineStartsAtStart,
      effortNames: effortNames(details).sort(),
    },
  };
}

/** What the story cards need: the aggregate and how many details are still pending. */
export interface StatsData {
  aggregate: RunAggregate;
  progress: Progress;
  /** True when the activity list came from the server cache instead of Strava. */
  fromCache: boolean;
}

export async function loadStats(session: Session): Promise<StatsData> {
  const { activities, requests } = await listActivities(session);
  const { eligible, details, pending } = await cachedDetails(session.athleteId, activities.filter(isYearRun));
  return {
    fromCache: requests === 0,
    aggregate: buildAggregate(activities, {
      bestEfforts: mergeBestEfforts(details),
      bestEffortsSource: pending.length ? 'pending' : 'api',
      cityAt: await cityAt(),
    }),
    progress: { done: eligible.length - pending.length, total: eligible.length },
  };
}

export interface SyncResult {
  progress: Progress;
  rate: RateState;
  fetched: number;
  /** Set when paused by rate limits: resume after this time (ms epoch). */
  waitUntil: number | null;
}

/**
 * Fetches pending activity details one by one for up to `budgetMs`, pausing at
 * 90% of the 15-minute (or daily) window. The client calls it again until done.
 */
export async function syncDetails(session: Session, budgetMs = 20_000): Promise<SyncResult> {
  const started = Date.now();
  const { activities } = await listActivities(session);
  const { eligible, pending } = await cachedDetails(session.athleteId, activities.filter(isYearRun));
  let fetched = 0;
  let waitUntil: number | null = null;
  for (const id of pending) {
    if (Date.now() - started > budgetMs) break;
    waitUntil = await pauseUntil();
    if (waitUntil) break;
    try {
      await fetchDetail(session, id);
      fetched++;
    } catch (e) {
      if (e instanceof StravaError && e.status === 429) {
        waitUntil = e.waitUntil ?? null;
        break;
      }
      throw e;
    }
  }
  return {
    progress: { done: eligible.length - pending.length + fetched, total: eligible.length },
    rate: await rateState(),
    fetched,
    waitUntil,
  };
}
