import { NextResponse, type NextRequest } from 'next/server';
import { clearAthleteCache, deauthorize, ensureFresh } from '@/lib/strava';
import { clearSession, readSession } from '@/lib/session';

export async function POST(req: NextRequest) {
  const session = await readSession();
  if (session) {
    try {
      await deauthorize((await ensureFresh(session)).accessToken);
    } catch {
      // The cookie is cleared anyway; the athlete can also revoke access from Strava settings.
    }
    await clearAthleteCache(session.athleteId);
  }
  await clearSession();
  return NextResponse.redirect(new URL('/?strava=disconnected', req.url), 303);
}
