/**
 * Heatmap without a base map (spec §5): the year's routes stacked on a grid,
 * brighter where you ran more often. The output carries no coordinates, no
 * bbox and no projection, only cell intensities.
 */
import { decodePolyline } from './polyline.ts';
import { toBase64 } from './bytes.ts';
import type { Heatmap } from './types.ts';

export interface HeatmapRoute {
  polyline: string;
  /** [lat, lng] of the start, when Strava gives one. Falls back to the first polyline point. */
  start?: number[] | null;
  meters: number;
}

export interface HeatmapOptions {
  size?: number;
  /** Radius around the main zone's center, in km. */
  radiusKm?: number;
  /** Margin around the zone, as a fraction of its side. */
  margin?: number;
  /** Meters cut from the start and end of each route (privacy fallback, spec §5). */
  trimMeters?: number;
  /** The map is cropped to cells crossed by at least this many different routes. */
  minRoutes?: number;
}

type Bounds = { minX: number; minY: number; maxX: number; maxY: number };
type Frame = { x0: number; y0: number; side: number };

/** Square frame around `b`, with a margin. */
function frame(b: Bounds, margin: number): Frame {
  const side = Math.max(b.maxX - b.minX, b.maxY - b.minY, 1e-7) * (1 + 2 * margin);
  return { x0: (b.minX + b.maxX) / 2 - side / 2, y0: (b.minY + b.maxY) / 2 - side / 2, side };
}

/** Cell bounds (inclusive) back to projected coordinates. */
function unframe(c: Bounds, f: Frame, size: number): Bounds {
  const k = f.side / size;
  return { minX: f.x0 + c.minX * k, minY: f.y0 + c.minY * k, maxX: f.x0 + (c.maxX + 1) * k, maxY: f.y0 + (c.maxY + 1) * k };
}

/** Cell box of every cell crossed by `min` or more routes; null when there are none. */
function denseBounds(counts: Uint32Array, size: number, min: number): Bounds | null {
  let minX = size, minY = size, maxX = -1, maxY = -1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (counts[y * size + x]! < min) continue;
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
  }
  return maxX < 0 ? null : { minX, minY, maxX, maxY };
}

/**
 * Routes drawn on a size × size grid, +1 per route per cell. Points outside the
 * frame split the line, so nothing is smeared along the edges.
 */
function draw(pieces: { route: number; xy: [number, number][] }[], f: Frame, size: number) {
  const counts = new Uint32Array(size * size);
  const stamp = new Int32Array(size * size).fill(-1);
  const touch = (x: number, y: number, route: number) => {
    const i = y * size + x;
    if (stamp[i] === route) return;
    stamp[i] = route;
    counts[i]!++;
  };
  const toCell = ([x, y]: [number, number]): [number, number] | null => {
    const cx = Math.floor(((x - f.x0) / f.side) * size);
    const cy = Math.floor(((y - f.y0) / f.side) * size);
    return cx < 0 || cy < 0 || cx >= size || cy >= size ? null : [cx, cy];
  };
  for (const { route, xy } of pieces) {
    let prev: [number, number] | null = null;
    for (const p of xy) {
      const cur = toCell(p);
      if (!cur) {
        prev = null;
        continue;
      }
      if (!prev) {
        touch(cur[0], cur[1], route);
        prev = cur;
        continue;
      }
      // Bresenham from prev to cur.
      let [x, y] = prev;
      const [x1, y1] = cur;
      const dx = Math.abs(x1 - x), sx = x < x1 ? 1 : -1;
      const dy = -Math.abs(y1 - y), sy = y < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        touch(x, y, route);
        if (x === x1 && y === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x += sx; }
        if (e2 <= dx) { err += dx; y += sy; }
      }
      prev = cur;
    }
  }
  return { counts, frame: f };
}

type LatLng = [number, number];

const EARTH_KM = 6371.0088;
const rad = (d: number) => (d * Math.PI) / 180;

export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Web Mercator to [0, 1] × [0, 1]. */
function project([lat, lng]: LatLng): [number, number] {
  const clamped = Math.max(-85.05112878, Math.min(85.05112878, lat));
  const s = Math.sin(rad(clamped));
  return [(lng + 180) / 360, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)];
}

function trim(points: LatLng[], meters: number): LatLng[] {
  if (meters <= 0 || points.length < 2) return points;
  const km = meters / 1000;
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1]! + haversineKm(points[i - 1]!, points[i]!));
  const total = cum[cum.length - 1]!;
  if (total <= 2 * km) return [];
  return points.filter((_, i) => cum[i]! >= km && cum[i]! <= total - km);
}

const validStart = (s: number[] | null | undefined): s is LatLng =>
  !!s && s.length === 2 && Number.isFinite(s[0]) && Number.isFinite(s[1]);

/** Center of the zone with the most kilometers, grouping starts in ~0.1° cells. */
function mainCenter(routes: { start: LatLng; meters: number }[]): LatLng | null {
  const cells = new Map<string, { meters: number; lat: number; lng: number }>();
  for (const r of routes) {
    const key = `${Math.floor(r.start[0] * 10)}:${Math.floor(r.start[1] * 10)}`;
    const c = cells.get(key) ?? { meters: 0, lat: 0, lng: 0 };
    const w = Math.max(r.meters, 1);
    c.meters += w;
    c.lat += r.start[0] * w;
    c.lng += r.start[1] * w;
    cells.set(key, c);
  }
  let best: { meters: number; lat: number; lng: number } | null = null;
  for (const c of cells.values()) if (!best || c.meters > best.meters) best = c;
  return best ? [best.lat / best.meters, best.lng / best.meters] : null;
}

/** Returns null when no route has a polyline (treadmill, manual, no GPS). */
export function buildHeatmap(input: HeatmapRoute[], opts: HeatmapOptions = {}): Heatmap | null {
  const size = opts.size ?? 256;
  const radiusKm = opts.radiusKm ?? 25;
  const margin = opts.margin ?? 0.05;

  const routes = input
    .map((r) => {
      const points = trim(decodePolyline(r.polyline), opts.trimMeters ?? 0);
      const start = validStart(r.start) ? (r.start as LatLng) : points[0];
      return start && points.length ? { points, start, meters: r.meters } : null;
    })
    .filter((r): r is { points: LatLng[]; start: LatLng; meters: number } => r !== null);
  const center = mainCenter(routes);
  if (!center) return null;

  // Each route split into runs of consecutive points inside the zone.
  const pieces: { route: number; xy: [number, number][] }[] = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  routes.forEach((r, route) => {
    let current: [number, number][] = [];
    for (const p of r.points) {
      if (haversineKm(center, p) > radiusKm) {
        if (current.length) pieces.push({ route, xy: current });
        current = [];
        continue;
      }
      const xy = project(p);
      current.push(xy);
      minX = Math.min(minX, xy[0]); maxX = Math.max(maxX, xy[0]);
      minY = Math.min(minY, xy[1]); maxY = Math.max(maxY, xy[1]);
    }
    if (current.length) pieces.push({ route, xy: current });
  });
  if (!pieces.length) return null;

  // Pass 1 on the whole zone; pass 2 crops to where at least two different
  // routes went, so one-off runs at the edge of the zone don't shrink the map.
  const full = { minX, minY, maxX, maxY };
  const first = draw(pieces, frame(full, margin), size);
  const dense = denseBounds(first.counts, size, opts.minRoutes ?? 2);
  const counts = dense ? draw(pieces, frame(unframe(dense, first.frame, size), margin), size).counts : first.counts;

  let max = 0;
  for (const c of counts) max = Math.max(max, c);
  const cells = new Uint8Array(size * size);
  const scale = Math.log1p(max);
  for (let i = 0; i < counts.length; i++) {
    const c = counts[i]!;
    if (c) cells[i] = Math.max(1, Math.min(255, Math.round((255 * Math.log1p(c)) / scale)));
  }
  return { w: size, h: size, cells: toBase64(cells) };
}
