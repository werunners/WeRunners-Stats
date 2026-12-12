/**
 * Synthetic runner for design work without Strava (/debug/graficas?demo=1).
 * Deterministic and fake: made-up coordinates, never real athlete data.
 */
import { buildAggregate, mergeBestEfforts, type RunAggregate, type StravaActivity } from '@werunners/core';

function encode(points: [number, number][]): string {
  let out = '', pLat = 0, pLng = 0;
  const enc = (v: number) => {
    let n = v < 0 ? ~(v << 1) : v << 1, s = '';
    while (n >= 0x20) { s += String.fromCharCode((0x20 | (n & 0x1f)) + 63); n >>= 5; }
    return s + String.fromCharCode(n + 63);
  };
  for (const [lat, lng] of points) {
    const a = Math.round(lat * 1e5), b = Math.round(lng * 1e5);
    out += enc(a - pLat) + enc(b - pLng);
    pLat = a; pLng = b;
  }
  return out;
}

export function demoAggregate(): RunAggregate {
  let seed = 42;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const acts: StravaActivity[] = [];
  const routes: [number, number][][] = Array.from({ length: 6 }, (_, r) => {
    const pts: [number, number][] = [[10 + r * 0.004, 20 + r * 0.003]];
    for (let i = 0; i < 40; i++) {
      const p = pts[pts.length - 1]!;
      pts.push([p[0] + Math.sin(i / 6 + r) * 0.0012, p[1] + Math.cos(i / 7 + r * 2) * 0.0012]);
    }
    return pts;
  });
  for (const year of [2025, 2026]) {
    for (let d = 0; d < (year === 2026 ? 344 : 365); d++) {
      if (rnd() < (year === 2026 ? 0.58 : 0.66)) continue;
      const date = new Date(Date.UTC(year, 0, 1 + d)).toISOString().slice(0, 10);
      const long = new Date(`${date}T00:00:00Z`).getUTCDay() === 0;
      const km = long ? 14 + rnd() * 10 : 4 + rnd() * 7;
      const hour = rnd() < 0.75 ? 6 : 19;
      const route = routes[Math.floor(rnd() * routes.length)]!;
      const pace = (year === 2026 ? 345 : 360) - (d / 365) * 20 + rnd() * 25;
      acts.push({
        id: acts.length + 1, sport_type: 'Run', start_date_local: `${date}T${String(hour).padStart(2, '0')}:05:00Z`,
        distance: km * 1000, moving_time: Math.round(km * pace), elapsed_time: Math.round(km * pace * 1.08),
        total_elevation_gain: Math.round(km * 9), map: { summary_polyline: encode(route) }, start_latlng: route[0],
        manual: false, trainer: false, workout_type: km > 20 ? 1 : 0, pr_count: rnd() < 0.08 ? 1 : 0,
        kudos_count: Math.floor(rnd() * 12), average_cadence: 85,
      });
    }
  }
  const bestEfforts = mergeBestEfforts([
    { id: 1, start_date_local: '2026-03-01T07:00:00Z', best_efforts: [{ name: '5K', distance: 5000, elapsed_time: 1_534, moving_time: 1_534, start_date_local: '2026-03-01T07:00:00Z' }] },
    { id: 2, start_date_local: '2026-05-17T07:00:00Z', best_efforts: [{ name: '10K', distance: 10000, elapsed_time: 3_265, moving_time: 3_265, start_date_local: '2026-05-17T07:00:00Z' }] },
    { id: 3, start_date_local: '2026-08-30T07:00:00Z', best_efforts: [{ name: 'Half-Marathon', distance: 21097, elapsed_time: 7_420, moving_time: 7_420, start_date_local: '2026-08-30T07:00:00Z' }] },
  ]);
  const agg = buildAggregate(acts, { bestEfforts, bestEffortsSource: 'api' });
  // Made-up travel year for the demo (no geocoding with fake coordinates).
  agg.cities = [
    { name: 'Mexico City', country: 'MX', runs: 131, firstMonth: 0 },
    { name: 'Monterrey', country: 'MX', runs: 6, firstMonth: 2 },
    { name: 'Rome', country: 'IT', runs: 4, firstMonth: 4 },
    { name: 'Brugge', country: 'BE', runs: 3, firstMonth: 7 },
    { name: 'London', country: 'GB', runs: 2, firstMonth: 9 },
  ];
  return agg;
}
