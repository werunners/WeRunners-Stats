import { NextResponse } from 'next/server';
import { devOnly, errorResponse, freshSession, notConnected } from '@/lib/apiSession';
import { syncDetails } from '@/lib/stats';

export async function POST() {
  const blocked = devOnly();
  if (blocked) return blocked;
  try {
    const session = await freshSession();
    if (!session) return notConnected();
    return NextResponse.json(await syncDetails(session));
  } catch (e) {
    return errorResponse(e);
  }
}
