import { timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { exchangeCode, REQUIRED_SCOPE } from '@/lib/strava';
import { STATE_COOKIE, writeSession } from '@/lib/session';

const back = (req: NextRequest, error: string) => NextResponse.redirect(new URL(`/?error=${error}`, req.url));

function sameState(a: string | undefined, b: string | null): boolean {
  if (!a || !b || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const store = await cookies();
  const expected = store.get(STATE_COOKIE)?.value;
  store.delete(STATE_COOKIE);

  if (!sameState(expected, params.get('state'))) return back(req, 'state');
  if (params.get('error')) return back(req, 'denied');
  const scope = params.get('scope') ?? '';
  if (!scope.split(',').includes(REQUIRED_SCOPE)) return back(req, 'scope');
  const code = params.get('code');
  if (!code) return back(req, 'denied');

  try {
    await writeSession(await exchangeCode(code, scope));
  } catch {
    return back(req, 'exchange');
  }
  return NextResponse.redirect(new URL('/2026', req.url));
}
