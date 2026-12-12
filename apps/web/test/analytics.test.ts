import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { activityBucket, roundTo, track } from '../lib/analytics.ts';

type Call = [string, string, Record<string, unknown>];
const g = globalThis as Record<string, unknown>;
const env = process.env as Record<string, string | undefined>;
const originalEnv = env.NODE_ENV;

function fakeBrowser(opts: { cookie?: string; lang?: string; gtag?: boolean }) {
  const calls: Call[] = [];
  const win: Record<string, unknown> = {};
  if (opts.gtag !== false) win.gtag = (...args: Call) => calls.push(args);
  g.window = win;
  g.document = { cookie: opts.cookie ?? '', documentElement: { lang: opts.lang ?? 'es-MX' } };
  return calls;
}

beforeEach(() => {
  console.debug = () => {};
});

afterEach(() => {
  delete g.window;
  delete g.document;
  env.NODE_ENV = originalEnv;
});

test('track does nothing without window (SSR)', () => {
  assert.doesNotThrow(() => track('cards_view', { card_count: 5 }));
});

test('track does not throw when gtag is missing (ad blocker)', () => {
  fakeBrowser({ gtag: false });
  assert.doesNotThrow(() => track('cards_view', { card_count: 5 }));
});

test('track adds ui_language from the cookie, else from <html lang>', () => {
  env.NODE_ENV = 'production';
  let calls = fakeBrowser({ cookie: 'a=1; wr_lang=en', lang: 'es-MX' });
  track('card_view', { card_id: 'total' });
  assert.deepEqual(calls, [['event', 'card_view', { card_id: 'total', ui_language: 'en' }]]);

  calls = fakeBrowser({ lang: 'es-MX' });
  track('card_view', { card_id: 'total' });
  assert.equal(calls[0]?.[2].ui_language, 'es');
});

test('track adds debug_mode only outside production', () => {
  env.NODE_ENV = 'production';
  let calls = fakeBrowser({});
  track('language_change', { from: 'es', to: 'en' });
  assert.equal('debug_mode' in (calls[0]?.[2] ?? {}), false);

  env.NODE_ENV = 'development';
  calls = fakeBrowser({});
  track('language_change', { from: 'es', to: 'en' });
  assert.equal(calls[0]?.[2].debug_mode, true);
});

test('aggregate helpers: activity buckets and rounding', () => {
  assert.deepEqual([0, 1, 25, 26, 100, 101, 250, 251].map(activityBucket), ['0', '1-25', '1-25', '26-100', '26-100', '101-250', '101-250', '251+']);
  assert.equal(roundTo(1234, 100), 1200);
  assert.equal(roundTo(46, 10), 50);
});
