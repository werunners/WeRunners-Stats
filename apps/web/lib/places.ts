import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { cityFinder, type CityRow, type Place } from '@werunners/core';

type Finder = (lat: number, lon: number) => Place | null;
let finder: Promise<Finder> | null = null;

/**
 * Start point → city, from GeoNames cities15000 (CC BY 4.0, https://www.geonames.org), trimmed to
 * name, country, position and population. Loaded once per server instance; no external calls.
 */
export function cityAt(): Promise<Finder> {
  // Literal path, so the build traces only this file.
  finder ??= readFile(path.join(process.cwd(), 'assets/geonames-cities15000.json'), 'utf8').then((text) =>
    cityFinder((JSON.parse(text) as { rows: CityRow[] }).rows),
  );
  return finder;
}
