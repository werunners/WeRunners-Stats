'use client';

import { useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { track, type Events } from '@/lib/analytics';

type Reason = Events['strava_connect_error']['reason'];
const REASONS: readonly Reason[] = ['access_denied', 'missing_scope', 'state_mismatch', 'token_error'];
/** Only marks that this browser connected before; holds no Strava data. */
const SEEN_KEY = 'wr_connected_before';

/**
 * Reports the result the Strava routes leave in ?strava=… (connected, error, full, disconnected)
 * once, then removes it from the URL so later page views do not carry it.
 */
export function StravaEvents({ athleteLimit }: { athleteLimit: number }) {
  const params = useSearchParams();
  const status = params.get('strava');
  const reason = params.get('reason');
  const sent = useRef<string | null>(null);

  useEffect(() => {
    if (!status) return;
    const key = `${status}:${reason ?? ''}`;
    if (sent.current === key) return; // Strict Mode runs effects twice in development
    sent.current = key;

    if (status === 'connected') {
      let firstTime = true;
      try {
        firstTime = localStorage.getItem(SEEN_KEY) === null;
        localStorage.setItem(SEEN_KEY, '1');
      } catch {
        // Storage blocked: count it as first time.
      }
      track('strava_connect_success', { first_time: firstTime });
    } else if (status === 'error') {
      track('strava_connect_error', { reason: REASONS.includes(reason as Reason) ? (reason as Reason) : 'unknown' });
    } else if (status === 'full') {
      track('capacity_full', { athlete_limit: athleteLimit });
    } else if (status === 'disconnected') {
      track('strava_disconnect', { placement: 'home' });
    }

    // Native history API: Next keeps its router in sync without refetching the page,
    // so the error message rendered from these params stays on screen.
    const url = new URL(window.location.href);
    url.searchParams.delete('strava');
    url.searchParams.delete('reason');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }, [status, reason, athleteLimit]);

  return null;
}
