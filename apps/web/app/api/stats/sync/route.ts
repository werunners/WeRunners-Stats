import { NextResponse } from 'next/server';
import { errorResponse, freshSession, notConnected } from '@/lib/apiSession';
import { syncDetails } from '@/lib/stats';

/** Fetches pending activity details (best efforts) in short rounds; the client repeats until done. */
export async function POST() {
  try {
    const session = await freshSession();
    if (!session) return notConnected();
    return NextResponse.json(await syncDetails(session, 8_000), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (e) {
    return errorResponse(e);
  }
}
