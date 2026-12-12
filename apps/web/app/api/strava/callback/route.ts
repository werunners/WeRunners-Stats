import { timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { exchangeCode, REQUIRED_SCOPE, StravaError } from '@/lib/strava';
import { STATE_COOKIE, writeSession } from '@/lib/session';

type Reason = 'access_denied' | 'missing_scope' | 'state_mismatch' | 'token_error';

// The result travels in ?strava=… so the page can report it to analytics; never code or state.
const back = (req: NextRequest, reason: Reason) => NextResponse.redirect(new URL(`/?strava=error&reason=${reason}`, req.url));

function sameState(a: string | undefined, b: string | null): boolean {
  if (!a || !b || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const store = await cookies();
  const expected = store.get(STATE_COOKIE)?.value;
  store.delete(STATE_COOKIE);

  if (!sameState(expected, params.get('state'))) return back(req, 'state_mismatch');
  if (params.get('error')) return back(req, 'access_denied');
  const scope = params.get('scope') ?? '';
  if (!scope.split(',').includes(REQUIRED_SCOPE)) return back(req, 'missing_scope');
  const code = params.get('code');
  if (!code) return back(req, 'access_denied');

  try {
    await writeSession(await exchangeCode(code, scope));
  } catch (e) {
    if (e instanceof StravaError && e.capacityFull) return NextResponse.redirect(new URL('/?strava=full', req.url));
    return back(req, 'token_error');
  }
  return NextResponse.redirect(new URL('/2026?strava=connected', req.url));
}
