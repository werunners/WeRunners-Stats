import 'server-only';
import { NextResponse } from 'next/server';
import { readSession, writeSession, type Session } from './session';
import { ensureFresh, StravaError } from './strava';

/** Session with a fresh token, or null. Writes the cookie back when it was refreshed. */
export async function freshSession(): Promise<Session | null> {
  const session = await readSession();
  if (!session) return null;
  const fresh = await ensureFresh(session);
  if (fresh !== session) await writeSession(fresh);
  return fresh;
}

export function errorResponse(e: unknown) {
  if (e instanceof StravaError) {
    // stage: where loading failed, for analytics (no athlete data).
    const stage = e.status === 429 ? 'rate_limit' : 'activities';
    return NextResponse.json({ error: e.message, status: e.status, stage, waitUntil: e.waitUntil ?? null }, { status: e.status === 401 ? 401 : 502 });
  }
  return NextResponse.json({ error: e instanceof Error ? e.message : 'Unknown error', stage: 'unknown' }, { status: 500 });
}

export const notConnected = () => NextResponse.json({ error: 'Not connected to Strava.' }, { status: 401 });

/** /debug and its APIs exist only in development (spec §7). */
export const devOnly = () => (process.env.NODE_ENV === 'production' ? new NextResponse(null, { status: 404 }) : null);
