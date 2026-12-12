import 'server-only';
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { StravaActivity, StravaActivityDetail, StravaAthlete } from '@werunners/core';
import type { Session } from './session';

/**
 * Spec §2: 2025 (for the comparison, §7.3) and 2026, with one extra day on each
 * side; years are filtered later by start_date_local.
 */
export const LIST_AFTER = 1735603200; // 2024-12-31T00:00Z
export const LIST_BEFORE = 1798848000; // 2027-01-02T00:00Z
export const REQUIRED_SCOPE = 'activity:read_all';
const SCOPES = 'read,activity:read_all';
/** Strava allows caching API data for up to 7 days. */
const CACHE_MAX_AGE_MS = 7 * 24 * 3600 * 1000;
/** Stop at 90% of a window (spec §5). */
const PAUSE_AT = 0.9;

function env(name: string, fallback?: string): string {
  const v = process.env[name] || fallback;
  if (!v) throw new Error(`Missing environment variable ${name} (see apps/web/.env.example).`);
  return v;
}

const config = () => ({
  clientId: env('STRAVA_CLIENT_ID'),
  clientSecret: env('STRAVA_CLIENT_SECRET'),
  redirectUri: env('STRAVA_REDIRECT_URI'),
  apiBase: env('STRAVA_API_BASE', 'https://www.strava.com/api/v3').replace(/\/$/, ''),
  oauthBase: env('STRAVA_OAUTH_BASE', 'https://www.strava.com/oauth').replace(/\/$/, ''),
  deauthorizePath: env('STRAVA_DEAUTHORIZE_PATH', '/deauthorize'),
});

/* ---------- OAuth ---------- */

export function authorizeUrl(state: string): string {
  const c = config();
  const url = new URL(`${c.oauthBase}/authorize`);
  url.search = new URLSearchParams({
    client_id: c.clientId,
    redirect_uri: c.redirectUri,
    response_type: 'code',
    approval_prompt: 'auto',
    scope: SCOPES,
    state,
  }).toString();
  return url.toString();
}

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete?: { id: number };
}

async function tokenRequest(params: Record<string, string>): Promise<TokenResponse> {
  const c = config();
  const res = await fetch(`${c.oauthBase}/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: c.clientId, client_secret: c.clientSecret, ...params }),
    cache: 'no-store',
  });
  if (!res.ok) {
    // Error bodies carry no tokens. Logged so the first "app is full" answer can be confirmed.
    const body = (await res.text().catch(() => '')).slice(0, 500);
    console.error(`[strava] token request failed (${res.status}):`, body);
    throw new StravaError(res.status, `Strava token request failed (${res.status}).`, undefined, isCapacityError(res.status, body));
  }
  return (await res.json()) as TokenResponse;
}

export async function exchangeCode(code: string, scope: string): Promise<Session> {
  const t = await tokenRequest({ code, grant_type: 'authorization_code' });
  if (!t.athlete?.id) throw new Error('Strava did not return the athlete.');
  return { accessToken: t.access_token, refreshToken: t.refresh_token, expiresAt: t.expires_at, athleteId: t.athlete.id, scope };
}

/** Refreshes when the token expires within 60 s. Returns the same object when still valid. */
export async function ensureFresh(session: Session): Promise<Session> {
  if (session.expiresAt > Date.now() / 1000 + 60) return session;
  const t = await tokenRequest({ grant_type: 'refresh_token', refresh_token: session.refreshToken });
  return { ...session, accessToken: t.access_token, refreshToken: t.refresh_token, expiresAt: t.expires_at };
}

export async function deauthorize(accessToken: string): Promise<void> {
  const c = config();
  await fetch(`${c.oauthBase}${c.deauthorizePath}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  });
}

/* ---------- Rate limits ---------- */

export interface Window {
  limit: number;
  usage: number;
}
export interface RateState {
  /** Overall limits (X-RateLimit-*), 15-minute and daily. */
  overall: { short: Window; daily: Window } | null;
  /** Read limits (X-ReadRateLimit-*), when Strava sends them. */
  read: { short: Window; daily: Window } | null;
  /** When the headers were read (ms). */
  at: number;
}

export class StravaError extends Error {
  constructor(public status: number, message: string, public waitUntil?: number, public capacityFull = false) {
    super(message);
  }
}

/**
 * Strava refuses the token exchange once the app reaches its athlete limit (403, "limit of
 * connected athletes exceeded"). To be confirmed against the logged body the first time it happens.
 */
export function isCapacityError(status: number, body: string): boolean {
  return status === 403 && /limit/i.test(body) && /athlete/i.test(body);
}

/** Athlete limit of the Strava app (STRAVA_ATHLETE_LIMIT, default 10). Sent to analytics only. */
export const athleteLimit = () => Number.parseInt(process.env.STRAVA_ATHLETE_LIMIT ?? '', 10) || 10;

/** Windows reset at :00, :15, :30, :45 UTC; the daily one at midnight UTC. */
export const nextQuarterHour = (now = Date.now()) => Math.floor(now / 900_000) * 900_000 + 900_000;
export const nextUtcMidnight = (now = Date.now()) => Math.floor(now / 86_400_000) * 86_400_000 + 86_400_000;

let rate: RateState = { overall: null, read: null, at: 0 };

function parsePair(limit: string | null, usage: string | null) {
  if (!limit || !usage) return null;
  const [l15, lDay] = limit.split(',').map(Number);
  const [u15, uDay] = usage.split(',').map(Number);
  if (![l15, lDay, u15, uDay].every((n) => Number.isFinite(n))) return null;
  return { short: { limit: l15!, usage: u15! }, daily: { limit: lDay!, usage: uDay! } };
}

function readRateHeaders(res: Response) {
  const overall = parsePair(res.headers.get('x-ratelimit-limit'), res.headers.get('x-ratelimit-usage'));
  const read = parsePair(res.headers.get('x-readratelimit-limit'), res.headers.get('x-readratelimit-usage'));
  if (overall || read) {
    rate = { overall: overall ?? rate.overall, read: read ?? rate.read, at: Date.now() };
    void writeJson(path.join(cacheRoot(), 'ratelimit.json'), rate);
  }
}

/** Current usage, treating windows that already reset as empty. */
export async function rateState(): Promise<RateState> {
  if (!rate.at) rate = (await readJson<RateState>(path.join(cacheRoot(), 'ratelimit.json'), Infinity)) ?? rate;
  const now = Date.now();
  const sameQuarter = nextQuarterHour(rate.at) === nextQuarterHour(now);
  const sameDay = nextUtcMidnight(rate.at) === nextUtcMidnight(now);
  const view = (w: RateState['overall']) =>
    w && {
      short: { ...w.short, usage: sameQuarter ? w.short.usage : 0 },
      daily: { ...w.daily, usage: sameDay ? w.daily.usage : 0 },
    };
  return { overall: view(rate.overall), read: view(rate.read), at: rate.at };
}

/** Time to wait (ms epoch) before the next request, or null to go ahead. */
export async function pauseUntil(): Promise<number | null> {
  const r = await rateState();
  let until: number | null = null;
  for (const w of [r.overall, r.read]) {
    if (!w) continue;
    if (w.daily.usage >= w.daily.limit * PAUSE_AT) until = Math.max(until ?? 0, nextUtcMidnight());
    else if (w.short.usage >= w.short.limit * PAUSE_AT) until = Math.max(until ?? 0, nextQuarterHour());
  }
  return until;
}

/* ---------- API ---------- */

async function apiGet<T>(session: Session, pathAndQuery: string): Promise<T> {
  const res = await fetch(`${config().apiBase}${pathAndQuery}`, {
    headers: { Authorization: `Bearer ${session.accessToken}` },
    cache: 'no-store',
  });
  readRateHeaders(res);
  if (res.status === 429) {
    const r = await rateState();
    const daily = [r.overall, r.read].some((w) => w && w.daily.usage >= w.daily.limit);
    const until = daily ? nextUtcMidnight() : nextQuarterHour();
    const h = (name: string) => res.headers.get(name) ?? '—';
    const usage = `overall ${h('x-ratelimit-usage')} of ${h('x-ratelimit-limit')}, read ${h('x-readratelimit-usage')} of ${h('x-readratelimit-limit')} (15 min, day)`;
    const body = await res.text().catch(() => '');
    console.error(`[strava] 429 ${pathAndQuery.split('?')[0]} ${usage} ${body.slice(0, 300)}`);
    const at = new Date(until).toLocaleTimeString('es-MX', { timeZone: 'America/Mexico_City', hour: '2-digit', minute: '2-digit' });
    throw new StravaError(429, `Strava rate limit reached: ${usage}. Retry after ${at} (CDMX). ${body.slice(0, 200)}`, until);
  }
  if (res.status === 401) throw new StravaError(401, 'Strava rejected the token. Connect again.');
  if (!res.ok) {
    // Strava explains errors as { message, errors: [{ resource, field, code }] }; no tokens in it.
    let detail = '';
    try {
      const body = (await res.json()) as { message?: string; errors?: { resource?: string; field?: string; code?: string }[] };
      detail = [body.message, ...(body.errors ?? []).map((e) => [e.resource, e.field, e.code].filter(Boolean).join('.'))]
        .filter(Boolean)
        .join(' · ');
    } catch {
      // Body was not JSON.
    }
    const where = pathAndQuery.split('?')[0];
    console.error(`[strava] ${res.status} ${where} ${detail}`);
    throw new StravaError(res.status, `Strava request failed (${res.status}) ${where}${detail ? `: ${detail}` : '.'}`);
  }
  return (await res.json()) as T;
}

/* ---------- Cache (raw responses, up to 7 days) ----------
 * Local: apps/web/.cache/strava. On Vercel the project folder is read-only, so the
 * cache lives in the instance's temporary folder and may vanish sooner.
 */

const cacheRoot = () => (process.env.VERCEL ? path.join(tmpdir(), 'strava') : path.join(process.cwd(), '.cache', 'strava'));
const athleteDir = (athleteId: number) => path.join(cacheRoot(), String(athleteId));

async function readJson<T>(file: string, maxAgeMs = CACHE_MAX_AGE_MS): Promise<T | null> {
  try {
    const s = await stat(file);
    if (Date.now() - s.mtimeMs > maxAgeMs) return null;
    return JSON.parse(await readFile(file, 'utf8')) as T;
  } catch {
    return null;
  }
}

/** Best effort: a failed cache write never breaks a request. */
async function writeJson(file: string, data: unknown): Promise<void> {
  try {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify(data));
  } catch (e) {
    console.error('[strava] cache write failed:', e instanceof Error ? e.message : e);
  }
}

export async function getAthlete(session: Session, refresh = false): Promise<StravaAthlete> {
  const file = path.join(athleteDir(session.athleteId), 'athlete.json');
  const cached = refresh ? null : await readJson<StravaAthlete>(file);
  if (cached) return cached;
  const athlete = await apiGet<StravaAthlete>(session, '/athlete');
  await writeJson(file, athlete);
  return athlete;
}

/** Every activity in the window, page by page until an empty page. */
export async function listActivities(session: Session, refresh = false): Promise<{ activities: StravaActivity[]; requests: number }> {
  const file = path.join(athleteDir(session.athleteId), 'activities-2025-2026.json');
  const cached = refresh ? null : await readJson<StravaActivity[]>(file);
  if (cached) return { activities: cached, requests: 0 };
  const all: StravaActivity[] = [];
  let requests = 0;
  for (let page = 1; page < 50; page++) {
    const batch = await apiGet<StravaActivity[]>(
      session,
      `/athlete/activities?after=${LIST_AFTER}&before=${LIST_BEFORE}&per_page=200&page=${page}`,
    );
    requests++;
    if (!batch.length) break;
    all.push(...batch);
  }
  await writeJson(file, all);
  return { activities: all, requests };
}

/** Deletes everything cached for an athlete (on disconnect). */
export async function clearAthleteCache(athleteId: number): Promise<void> {
  await rm(athleteDir(athleteId), { recursive: true, force: true });
}

const detailFile = (athleteId: number, id: number) => path.join(athleteDir(athleteId), 'activities', `${id}.json`);

export function getCachedDetail(athleteId: number, id: number): Promise<StravaActivityDetail | null> {
  return readJson<StravaActivityDetail>(detailFile(athleteId, id));
}

export async function fetchDetail(session: Session, id: number): Promise<StravaActivityDetail> {
  const detail = await apiGet<StravaActivityDetail>(session, `/activities/${id}`);
  await writeJson(detailFile(session.athleteId, id), detail);
  return detail;
}
