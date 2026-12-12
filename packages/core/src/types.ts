import type { CityVisit } from './places.ts';
/**
 * Types for We Runners 2026 Stats. Spec: specs/metricas-running-2026.md (v7).
 *
 * Input types list only the Strava fields we use (spec §3). Anything else in a
 * Strava response is ignored, and names, descriptions and coordinates never
 * reach the aggregate.
 */

export type RunSportType = 'Run' | 'TrailRun' | 'VirtualRun';

/** Subset of Strava's SummaryActivity (GET /athlete/activities). */
export interface StravaActivity {
  id: number;
  sport_type: string;
  /** Local wall-clock time with a misleading "Z" suffix, e.g. "2026-03-14T07:12:00Z". */
  start_date_local: string;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  total_elevation_gain?: number | null;
  average_speed?: number | null;
  max_speed?: number | null;
  map?: { summary_polyline?: string | null } | null;
  /** [lat, lng]; empty array or null without GPS. */
  start_latlng?: number[] | null;
  trainer?: boolean;
  manual?: boolean;
  /** 1 = Race, 2 = long run, 3 = workout (runs). */
  workout_type?: number | null;
  pr_count?: number;
  achievement_count?: number;
  kudos_count?: number;
  comment_count?: number;
  athlete_count?: number;
  total_photo_count?: number;
  /** Strava reports one leg (strides/min); steps/min = value × 2. */
  average_cadence?: number | null;
}

/** One entry of DetailedActivity.best_efforts. */
export interface StravaBestEffort {
  name: string;
  distance: number;
  elapsed_time: number;
  moving_time: number;
  start_date_local: string;
  pr_rank?: number | null;
}

/** Subset of DetailedActivity (GET /activities/{id}). */
export interface StravaActivityDetail {
  id: number;
  start_date_local: string;
  best_efforts?: StravaBestEffort[] | null;
}

/** Subset of DetailedAthlete (GET /athlete). */
export interface StravaAthlete {
  id: number;
  username?: string | null;
}

export type BestEffortKey = '5k' | '10k' | 'half' | 'marathon';
export const BEST_EFFORT_KEYS: readonly BestEffortKey[] = ['5k', '10k', 'half', 'marathon'];

export type BestEfforts = Partial<Record<BestEffortKey, { seconds: number; date: string }>>;

/** Previous-year totals for the comparison (spec §7.3). Summary endpoint only, no extra details. */
export interface PreviousYear {
  year: 2025;
  runs: number;
  meters: number;
  movingSeconds: number;
  days: number;
  /** Non-manual runs only, as for 2026. */
  paceMeters: number;
  paceSeconds: number;
  /** Whole meters per local month (12), for month-by-month and cumulative charts. */
  monthlyMeters: number[];
}

export interface Heatmap {
  w: number;
  h: number;
  /** base64 of a Uint8Array of w × h, row-major, log-scaled 0–255. */
  cells: string;
}

/** Spec §9. Summable counters only; display numbers come from deriveStats(). */
export interface RunAggregate {
  schema: 1;
  year: 2026;
  runs: number;
  meters: number;
  movingSeconds: number;
  elapsedSeconds: number;
  elevationMeters: number;

  /** Per local day of year (index 0 = Jan 1). */
  dailyRuns: number[];
  /** Whole meters per local day of year. */
  dailyMeters: number[];
  /** Runs by weekday (0 = Monday) × local start hour. Excludes manual entries. */
  hourWeekday: number[][];

  /** Meters by kind of run. */
  byType: { road: number; trail: number; treadmill: number };
  /** Run counts: [<5, 5–10, 10–21.1, 21.1–42.2, 42.2+] km. */
  distanceBuckets: number[];
  races: number;
  prs: number;
  kudos: number;

  /** Non-manual runs only: the base for pace. */
  paceMeters: number;
  paceSeconds: number;
  monthlyPaceMeters: number[];
  monthlyPaceSeconds: number[];

  longestRun: { meters: number; date: string } | null;
  firstRun: string | null;
  lastRun: string | null;

  cadence: { steps: number; runs: number };
  startCells: number;

  bestEfforts: BestEfforts;
  bestEffortsSource: 'api' | 'export' | 'pending';

  heatmap: Heatmap | null;

  /** Cities where runs started (names and counts only, no coordinates). */
  cities: CityVisit[];

  previous: PreviousYear | null;
}

export interface Comparison {
  current: number;
  previous: number;
  change: number | null;
}

export type TimeSlot = 'earlyMorning' | 'morning' | 'midday' | 'afternoon' | 'night';

/** Derived from a RunAggregate; never stored. Units stay in meters and seconds. */
export interface WrappedStats {
  year: number;
  runs: number;
  meters: number;
  movingSeconds: number;
  elevationMeters: number;
  everests: number;
  /** Seconds per kilometer over non-manual runs; null without data. */
  paceSecondsPerKm: number | null;
  daysRunning: number;
  dayStreak: { days: number; start: string; end: string } | null;
  weekStreak: { weeks: number; start: string; end: string } | null;
  bestMonth: { month: number; meters: number } | null;
  mostRunsMonth: { month: number; runs: number } | null;
  bestWeek: { start: string; end: string; meters: number } | null;
  monthlyRuns: number[];
  monthlyMeters: number[];
  longestRun: { meters: number; date: string } | null;
  /** Q1 vs Q4 pace in s/km; positive `delta` = faster at the end of the year. */
  paceTrend: { early: number; late: number; delta: number } | null;
  distanceBuckets: number[];
  favoriteSlot: { slot: TimeSlot; runs: number } | null;
  favoriteWeekday: { weekday: number; runs: number } | null;
  /** Busiest weekday × hour cell, for the "When do you run?" grid. */
  peak: { weekday: number; hour: number; runs: number } | null;
  stoppedSeconds: number;
  steps: { steps: number; runs: number } | null;
  kudos: number;
  startCells: number;
  longestBreak: { days: number; start: string; end: string } | null;
  prs: number;
  races: number;
  firstRun: string | null;
  lastRun: string | null;
  bestEfforts: BestEfforts;
  bestEffortsSource: RunAggregate['bestEffortsSource'];
  /** This year vs the previous one; `change` = current / previous − 1 (null when previous is 0). */
  comparison: {
    year: number;
    runs: Comparison;
    meters: Comparison;
    movingSeconds: Comparison;
    days: Comparison;
    /** Seconds per kilometer. */
    pace: { current: number | null; previous: number | null };
  } | null;
  grids: {
    /** 7 × 24 run counts and their 0–4 levels. */
    hourWeekday: { values: number[][]; levels: number[][] };
    /** Day-of-year meters and their 0–4 levels; `lead` = blank cells before Jan 1 (Monday-first). */
    year: { values: number[]; levels: number[]; lead: number };
  };
}
