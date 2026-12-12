/**
 * GA4 custom events. The only place that talks to gtag: components call track() with values
 * they already computed. Never pass Strava objects, ids, names, tokens or coordinates here.
 */

export type UiLanguage = 'es' | 'en';

/** Closed list of events and their parameters. */
export type Events = {
  strava_connect_click: { placement: 'hero' | 'header' | 'retry' };
  strava_connect_success: { first_time: boolean };
  strava_connect_error: { reason: 'access_denied' | 'missing_scope' | 'state_mismatch' | 'token_error' | 'unknown' };
  strava_disconnect: { placement: string };
  capacity_full: { athlete_limit: number };
  data_loaded: { activity_count: number; activity_bucket: string; load_time_ms: number; from_cache: boolean; has_heatmap: boolean };
  data_load_error: { stage: 'activities' | 'athlete' | 'rate_limit' | 'unknown' };
  best_efforts_ready: { processed_count: number; efforts_found: number; wait_seconds: number };
  cards_view: { card_count: number };
  card_view: { card_id: string };
  promo_card_view: { promo_id: string };
  language_change: { from: UiLanguage; to: UiLanguage };
  card_download: { card_id: string; format: 'horizontal' | 'vertical' };
  share: { method: string; content_type: 'card'; item_id: string };
  promo_card_click: { promo_id: string; destination: 'w3runn3rs' | 'tienda' | 'otro'; link_domain: string };
};

type Gtag = (command: 'event', name: string, params: Record<string, unknown>) => void;

/** Interface language: the wr_lang cookie the toggle writes, else the <html lang> the server set. */
export function uiLanguage(): UiLanguage {
  const cookie = /(?:^|;\s*)wr_lang=(es|en)\b/.exec(document.cookie)?.[1];
  if (cookie === 'es' || cookie === 'en') return cookie;
  return document.documentElement.lang.startsWith('es') ? 'es' : 'en';
}

export function track<E extends keyof Events>(name: E, params: Events[E]): void {
  if (typeof window === 'undefined') return;
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  const dev = process.env.NODE_ENV !== 'production';
  // `language` is reserved by GA for the browser language, hence ui_language.
  const payload: Record<string, unknown> = { ...params, ui_language: uiLanguage() };
  if (dev) {
    payload.debug_mode = true;
    console.debug('[ga]', name, payload);
  }
  if (typeof gtag !== 'function') return; // SSR or blocked by an ad blocker
  try {
    gtag('event', name, payload);
  } catch {
    // Analytics must never break the page.
  }
}

/** Rounding helpers so numbers stay aggregate. */
export const roundTo = (value: number, step: number) => Math.round(value / step) * step;

export function activityBucket(count: number): string {
  if (count <= 0) return '0';
  if (count <= 25) return '1-25';
  if (count <= 100) return '26-100';
  if (count <= 250) return '101-250';
  return '251+';
}
