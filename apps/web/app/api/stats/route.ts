import { NextResponse } from 'next/server';
import { errorResponse, freshSession, notConnected } from '@/lib/apiSession';
import { loadStats } from '@/lib/stats';

/** The athlete's aggregate for the story cards. No names, descriptions or coordinates. */
export async function GET() {
  try {
    const session = await freshSession();
    if (!session) return notConnected();
    return NextResponse.json(await loadStats(session), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (e) {
    return errorResponse(e);
  }
}
