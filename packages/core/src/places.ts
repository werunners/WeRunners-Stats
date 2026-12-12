/**
 * Cities where the athlete ran, from each run's start point and an offline city table
 * (GeoNames cities15000). Coordinates are used only here; the aggregate keeps names and counts.
 */

/** [name, ISO 3166-1 alpha-2 country, latitude × 10⁴, longitude × 10⁴, population]. */
export type CityRow = [string, string, number, number, number];
export interface Place {
  name: string;
  country: string;
}
export interface CityVisit extends Place {
  runs: number;
  /** First month with a run there, 0 = January. */
  firstMonth: number;
}

const KM_PER_DEGREE = 111.2;

/**
 * How far a city's pull reaches, in km. Bigger cities absorb their boroughs and suburbs:
 * ~4 km at 100k people, ~19 km at 9M (Bruges takes Sint-Andries, London takes Blackheath).
 */
export const cityReach = (population: number) => 4 * Math.pow(Math.max(population, 15_000) / 100_000, 0.35);

/**
 * Returns a lookup from a start point to its city: the most populated city whose reach covers
 * the point, else the nearest one. Results are memoized per ~1 km cell (most runs start at home).
 */
export function cityFinder(rows: readonly CityRow[]): (lat: number, lon: number) => Place | null {
  const memo = new Map<string, Place | null>();
  return (lat, lon) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    const key = `${Math.round(lat * 100)}:${Math.round(lon * 100)}`;
    if (memo.has(key)) return memo.get(key)!;
    const k = Math.cos((lat * Math.PI) / 180);
    let nearest: CityRow | null = null;
    let nearestKm = Infinity;
    let biggest: CityRow | null = null;
    for (const r of rows) {
      const dy = r[2] / 1e4 - lat;
      const dx = (r[3] / 1e4 - lon) * k;
      const km = Math.sqrt(dx * dx + dy * dy) * KM_PER_DEGREE;
      if (km < nearestKm) {
        nearestKm = km;
        nearest = r;
      }
      if (km <= cityReach(r[4]) && (!biggest || r[4] > biggest[4])) biggest = r;
    }
    const hit = biggest ?? nearest;
    const place = hit ? { name: hit[0], country: hit[1] } : null;
    memo.set(key, place);
    return place;
  };
}

/** Groups runs by city: most runs first, then the earliest visited. */
export function tallyCities(visits: readonly { place: Place; month: number }[]): CityVisit[] {
  const byKey = new Map<string, CityVisit>();
  for (const { place, month } of visits) {
    const key = `${place.country}:${place.name}`;
    const v = byKey.get(key);
    if (v) {
      v.runs++;
      v.firstMonth = Math.min(v.firstMonth, month);
    } else byKey.set(key, { ...place, runs: 1, firstMonth: month });
  }
  return [...byKey.values()].sort((a, b) => b.runs - a.runs || a.firstMonth - b.firstMonth || a.name.localeCompare(b.name));
}
