/**
 * RunAggregate <-> compact payload (cart attribute, share link).
 *   payload = base64url( deflate-raw( UTF-8( JSON.stringify(aggregate) ) ) )
 * Uses CompressionStream / DecompressionStream (modern browsers, Node >= 18).
 */
import type { RunAggregate } from './types.ts';
import { BEST_EFFORT_KEYS } from './types.ts';
import { daysInYear } from './time.ts';
import { STATS_YEAR } from './aggregate.ts';
import { fromBase64Url, toBase64Url } from './bytes.ts';

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function encodeAggregate(agg: RunAggregate): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(agg));
  return toBase64Url(await pipe(json, new CompressionStream('deflate-raw')));
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isNums = (v: unknown, length: number) => Array.isArray(v) && v.length === length && v.every(isNum);
const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Structural check: a payload comes from outside, so treat it as untrusted. */
export function assertRunAggregate(v: unknown): asserts v is RunAggregate {
  const bad = (what: string): never => {
    throw new Error(`Invalid stats payload (${what}).`);
  };
  if (!v || typeof v !== 'object') bad('format');
  const a = v as Record<string, unknown>;
  if (a.schema !== 1) bad('schema');
  if (a.year !== STATS_YEAR) bad('year');
  for (const k of ['runs', 'meters', 'movingSeconds', 'elapsedSeconds', 'elevationMeters', 'races', 'prs', 'kudos', 'paceMeters', 'paceSeconds', 'startCells'] as const) {
    if (!isNum(a[k])) bad(k);
  }
  const days = daysInYear(STATS_YEAR);
  if (!isNums(a.dailyRuns, days)) bad('dailyRuns');
  if (!isNums(a.dailyMeters, days)) bad('dailyMeters');
  const hw = a.hourWeekday;
  if (!Array.isArray(hw) || hw.length !== 7 || !hw.every((r) => isNums(r, 24))) bad('hourWeekday');
  const bt = a.byType as Record<string, unknown> | undefined;
  if (!bt || !['road', 'trail', 'treadmill'].every((k) => isNum(bt[k]))) bad('byType');
  if (!isNums(a.distanceBuckets, 5)) bad('distanceBuckets');
  if (!isNums(a.monthlyPaceMeters, 12) || !isNums(a.monthlyPaceSeconds, 12)) bad('monthlyPace');
  const lr = a.longestRun as Record<string, unknown> | null;
  if (lr !== null && (!lr || !isNum(lr.meters) || !isDate(lr.date))) bad('longestRun');
  if (!(a.firstRun === null || isDate(a.firstRun)) || !(a.lastRun === null || isDate(a.lastRun))) bad('firstRun/lastRun');
  const c = a.cadence as Record<string, unknown> | undefined;
  if (!c || !isNum(c.steps) || !isNum(c.runs)) bad('cadence');
  const be = a.bestEfforts as Record<string, unknown> | undefined;
  if (!be || typeof be !== 'object') bad('bestEfforts');
  for (const [k, e] of Object.entries(be!)) {
    const ok = (BEST_EFFORT_KEYS as readonly string[]).includes(k) && !!e && typeof e === 'object' &&
      isNum((e as Record<string, unknown>).seconds) && isDate((e as Record<string, unknown>).date);
    if (!ok) bad(`bestEfforts.${k}`);
  }
  if (!['api', 'export', 'pending'].includes(a.bestEffortsSource as string)) bad('bestEffortsSource');
  const prev = a.previous as Record<string, unknown> | null;
  if (prev !== null) {
    if (!prev || prev.year !== STATS_YEAR - 1) bad('previous');
    for (const k of ['runs', 'meters', 'movingSeconds', 'days', 'paceMeters', 'paceSeconds']) if (!isNum(prev![k])) bad(`previous.${k}`);
    if (!isNums(prev!.monthlyMeters, 12)) bad('previous.monthlyMeters');
  }
  const cities = a.cities;
  if (!Array.isArray(cities) || cities.length > 500) bad('cities');
  for (const c of cities as Record<string, unknown>[]) {
    const ok = !!c && typeof c.name === 'string' && c.name.length > 0 && c.name.length <= 100 &&
      typeof c.country === 'string' && /^[A-Z]{2}$/.test(c.country) && isNum(c.runs) &&
      Number.isInteger(c.firstMonth) && (c.firstMonth as number) >= 0 && (c.firstMonth as number) <= 11;
    if (!ok) bad('cities item');
  }
  const hm = a.heatmap as Record<string, unknown> | null;
  if (hm !== null) {
    if (!hm || !isNum(hm.w) || !isNum(hm.h) || typeof hm.cells !== 'string') bad('heatmap');
    if (Math.floor((hm!.cells as string).length * 3 / 4) < (hm!.w as number) * (hm!.h as number)) bad('heatmap size');
  }
}

export async function decodeAggregate(payload: string): Promise<RunAggregate> {
  let parsed: unknown;
  try {
    const bytes = await pipe(fromBase64Url(payload.trim()), new DecompressionStream('deflate-raw'));
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error('Invalid stats payload (corrupted).');
  }
  assertRunAggregate(parsed);
  return parsed;
}
