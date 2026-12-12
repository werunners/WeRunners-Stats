import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { authorizeUrl } from '@/lib/strava';
import { cookieOptions, STATE_COOKIE } from '@/lib/session';
import { TERMS_COOKIE, TERMS_VERSION } from '@/lib/site';

export async function GET(req: NextRequest) {
  // Connecting requires accepting the privacy policy and terms (the checkbox under the button).
  if (req.nextUrl.searchParams.get('accept') !== '1') return NextResponse.redirect(new URL('/', req.url));
  const store = await cookies();
  // Remembers which version was accepted, so the box stays checked until the terms change.
  store.set(TERMS_COOKIE, TERMS_VERSION, cookieOptions(60 * 60 * 24 * 365));
  const state = randomBytes(24).toString('base64url');
  store.set(STATE_COOKIE, state, cookieOptions(600));
  return NextResponse.redirect(authorizeUrl(state));
}
