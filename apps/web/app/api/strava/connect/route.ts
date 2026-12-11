import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { authorizeUrl } from '@/lib/strava';
import { cookieOptions, STATE_COOKIE } from '@/lib/session';

export async function GET() {
  const state = randomBytes(24).toString('base64url');
  (await cookies()).set(STATE_COOKIE, state, cookieOptions(600));
  return NextResponse.redirect(authorizeUrl(state));
}
