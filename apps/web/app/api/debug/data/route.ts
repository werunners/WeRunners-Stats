import { NextResponse, type NextRequest } from 'next/server';
import { devOnly, errorResponse, freshSession, notConnected } from '@/lib/apiSession';
import { loadDebugData } from '@/lib/stats';

export async function GET(req: NextRequest) {
  const blocked = devOnly();
  if (blocked) return blocked;
  try {
    const session = await freshSession();
    if (!session) return notConnected();
    const refresh = req.nextUrl.searchParams.get('refresh') === '1';
    return NextResponse.json(await loadDebugData(session, refresh));
  } catch (e) {
    return errorResponse(e);
  }
}
