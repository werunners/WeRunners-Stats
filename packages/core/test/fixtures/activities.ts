/** Synthetic Strava activities for tests. Never real athlete data. */
import type { StravaActivity, StravaActivityDetail } from '../../src/index.ts';

let nextId = 1;

/** Google polyline encoder (test-only), to build routes from known points. */
export function encodePolyline(points: [number, number][]): string {
  let out = '';
  let pLat = 0;
  let pLng = 0;
  const enc = (v: number) => {
    let n = v < 0 ? ~(v << 1) : v << 1;
    let s = '';
    while (n >= 0x20) {
      s += String.fromCharCode((0x20 | (n & 0x1f)) + 63);
      n >>= 5;
    }
    return s + String.fromCharCode(n + 63);
  };
  for (const [lat, lng] of points) {
    const iLat = Math.round(lat * 1e5);
    const iLng = Math.round(lng * 1e5);
    out += enc(iLat - pLat) + enc(iLng - pLng);
    pLat = iLat;
    pLng = iLng;
  }
  return out;
}

/** A small loop near a made-up park, offset so routes differ. */
export function loop(lat: number, lng: number, size = 0.01): [number, number][] {
  return [
    [lat, lng],
    [lat + size, lng],
    [lat + size, lng + size],
    [lat, lng + size],
    [lat, lng],
  ];
}

export function run(over: Partial<StravaActivity> & { start_date_local: string }): StravaActivity {
  const route = loop(19.4, -99.17);
  return {
    id: nextId++,
    sport_type: 'Run',
    distance: 8_000,
    moving_time: 2_640,
    elapsed_time: 2_900,
    total_elevation_gain: 40,
    average_speed: 3.03,
    max_speed: 4.5,
    map: { summary_polyline: encodePolyline(route) },
    start_latlng: route[0],
    trainer: false,
    manual: false,
    workout_type: 0,
    pr_count: 0,
    kudos_count: 3,
    average_cadence: 85,
    ...over,
  };
}

export function detail(id: number, date: string, efforts: [string, number][]): StravaActivityDetail {
  return {
    id,
    start_date_local: `${date}T07:00:00Z`,
    best_efforts: efforts.map(([name, seconds]) => ({
      name,
      distance: 0,
      elapsed_time: seconds,
      moving_time: seconds,
      start_date_local: `${date}T07:10:00Z`,
    })),
  };
}
