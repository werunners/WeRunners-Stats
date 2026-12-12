import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAggregate, buildHeatmap, decodeAggregate, decodePolyline, deriveStats, encodeAggregate, equivalence,
  fmtDistance, fmtElevation, fmtPace, format, fromBase64, funFacts, mergeBestEfforts, needsDetail,
  cityFinder, placeFacts, cardNumbers, type CityRow,
} from '../src/index.ts';
import { detail, encodePolyline, loop, run } from './fixtures/activities.ts';


test('filter: keeps Run, TrailRun and VirtualRun; drops Ride, Walk and Hike', () => {
  const acts = [
    run({ start_date_local: '2026-03-01T07:00:00Z' }),
    run({ start_date_local: '2026-03-02T07:00:00Z', sport_type: 'TrailRun' }),
    run({ start_date_local: '2026-03-03T07:00:00Z', sport_type: 'VirtualRun', map: null, start_latlng: [] }),
    run({ start_date_local: '2026-03-04T07:00:00Z', sport_type: 'Ride' }),
    run({ start_date_local: '2026-03-05T07:00:00Z', sport_type: 'Walk' }),
    run({ start_date_local: '2026-03-06T07:00:00Z', sport_type: 'Hike' }),
  ];
  const agg = buildAggregate(acts);
  assert.equal(agg.runs, 3);
  assert.equal(agg.meters, 24_000);
  assert.deepEqual(agg.byType, { road: 8_000, trail: 8_000, treadmill: 8_000 });
});

test('year edge: local time decides (UTC−6)', () => {
  // 31 Dec 2026 23:30 local = 1 Jan 2027 05:30 UTC → counts in 2026.
  const inside = run({ start_date_local: '2026-12-31T23:30:00Z' });
  // 31 Dec 2025 22:00 local = 1 Jan 2026 04:00 UTC → does not count.
  const outside = run({ start_date_local: '2025-12-31T22:00:00Z' });
  const agg = buildAggregate([inside, outside]);
  assert.equal(agg.runs, 1);
  assert.equal(agg.dailyRuns[364], 1);
  assert.equal(agg.lastRun, '2026-12-31');
  assert.equal(agg.hourWeekday[3]![23], 1); // Thursday, 11 pm
  assert.equal(needsDetail(outside), false);
});

test('manual entries count for distance and days, not pace, favorite time or heatmap', () => {
  const manual = run({ start_date_local: '2026-05-10T06:00:00Z', manual: true, distance: 10_000, moving_time: 3_000 });
  const agg = buildAggregate([manual]);
  assert.equal(agg.runs, 1);
  assert.equal(agg.meters, 10_000);
  assert.equal(agg.dailyRuns.filter((v) => v > 0).length, 1);
  assert.equal(agg.paceMeters, 0);
  assert.equal(agg.hourWeekday.flat().reduce((a, b) => a + b, 0), 0);
  assert.equal(agg.heatmap, null);
  assert.equal(needsDetail(manual), false);
  const stats = deriveStats(agg);
  assert.equal(stats.paceSecondsPerKm, null);
  assert.equal(stats.peak, null);
});

test('heatmap: a treadmill run without polyline does not break it; no polylines → null', () => {
  const treadmill = run({ start_date_local: '2026-02-01T07:00:00Z', sport_type: 'VirtualRun', map: { summary_polyline: '' }, start_latlng: null });
  assert.equal(buildAggregate([treadmill]).heatmap, null);

  const outdoor = run({ start_date_local: '2026-02-02T07:00:00Z' });
  const agg = buildAggregate([treadmill, outdoor]);
  assert.ok(agg.heatmap);
  assert.equal(agg.heatmap.w, 256);
  const cells = fromBase64(agg.heatmap.cells);
  assert.equal(cells.length, 256 * 256);
  assert.ok(cells.some((v) => v > 0));
});

test('heatmap: keeps the main zone and stores no coordinates', () => {
  const home = Array.from({ length: 5 }, (_, i) =>
    run({ start_date_local: `2026-04-0${i + 1}T07:00:00Z`, map: { summary_polyline: encodePolyline(loop(19.4, -99.17)) } }));
  const trip = run({ start_date_local: '2026-04-20T07:00:00Z', start_latlng: [40.7, -74.0], map: { summary_polyline: encodePolyline(loop(40.7, -74.0)) } });
  const agg = buildAggregate([...home, trip]);
  const json = JSON.stringify(agg);
  assert.ok(!json.includes('19.4') && !json.includes('-99.17') && !json.includes('40.7'));
  // Five identical loops at home → the brightest cells saturate at 255.
  const cells = fromBase64(agg.heatmap!.cells);
  assert.equal(Math.max(...cells), 255);
});

test('streaks: ISO week streak across months, with gaps', () => {
  const dates = ['2026-01-28', '2026-02-04', '2026-02-05', '2026-02-11', '2026-03-25'];
  const agg = buildAggregate(dates.map((d) => run({ start_date_local: `${d}T07:00:00Z` })));
  const s = deriveStats(agg);
  assert.deepEqual(s.weekStreak, { weeks: 3, start: '2026-01-26', end: '2026-02-15' });
  assert.deepEqual(s.dayStreak, { days: 2, start: '2026-02-04', end: '2026-02-05' });
  assert.deepEqual(s.longestBreak, { days: 41, start: '2026-02-12', end: '2026-03-24' });
  assert.equal(s.daysRunning, 5);
  assert.equal(s.monthlyRuns[1], 3);
  assert.deepEqual(s.favoriteSlot, { slot: 'morning', runs: 5 });
});

test('best efforts: minimum per distance, missing distances stay absent', () => {
  const best = mergeBestEfforts([
    detail(1, '2026-03-14', [['400m', 80], ['5k', 1_300], ['10k', 2_750]]),
    detail(2, '2026-06-01', [['5k', 1_250], ['10k', 2_800]]),
    detail(3, '2026-07-01', []),
  ]);
  assert.deepEqual(best, { '5k': { seconds: 1_250, date: '2026-06-01' }, '10k': { seconds: 2_750, date: '2026-03-14' } });

  const half = mergeBestEfforts([detail(4, '2026-10-12', [['Half-Marathon', 6_100]])]);
  assert.deepEqual(Object.keys(half), ['half']);

  const agg = buildAggregate([run({ start_date_local: '2026-06-01T07:00:00Z' })], { bestEfforts: best, bestEffortsSource: 'api' });
  const rows = format(deriveStats(agg), 'es').rows;
  const half21 = rows.find((r) => r.key === 'best.half')!;
  assert.equal(half21.value, '—');
  assert.equal(half21.note, 'Tu reto 2027');
  assert.equal(rows.find((r) => r.key === 'best.5k')!.value, '20:50');
});

test('polyline: decodes the known vector from Google docs', () => {
  assert.deepEqual(decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@'), [
    [38.5, -120.2],
    [40.7, -120.95],
    [43.252, -126.453],
  ]);
});

test('units: miles, feet and pace', () => {
  assert.equal(fmtDistance(42_195, 'en'), '26.2 mi');
  assert.equal(fmtDistance(42_195, 'es'), '42.2 km');
  assert.equal(fmtElevation(1_000, 'en'), '3,281 ft');
  assert.equal(fmtElevation(1_000, 'es'), '1,000 m');
  assert.equal(fmtPace(300, 'es'), '5:00 min/km');
  assert.equal(fmtPace(300, 'en'), '8:03 min/mi');
});

test('equivalence: spec example (1,642 km)', () => {
  assert.equal(equivalence(1_642_000, 'es').text, '38 maratones, o correr de la CDMX a Cancún.');
  assert.equal(equivalence(1_642_000, 'en').text, '38 marathons, or running from New York to Chicago.');
  assert.equal(equivalence(300_000, 'es').text, '7 maratones, o correr 2 veces de la CDMX a Puebla.');
  assert.equal(equivalence(10_000, 'es').text, null);
});

test('share: encodeAggregate / decodeAggregate round trip', async () => {
  const acts = [
    run({ start_date_local: '2026-01-10T06:30:00Z', workout_type: 1, pr_count: 2 }),
    run({ start_date_local: '2026-09-21T18:00:00Z', distance: 21_300, moving_time: 6_500, sport_type: 'TrailRun' }),
  ];
  const agg = buildAggregate(acts, {
    bestEfforts: { '5k': { seconds: 1_300, date: '2026-01-10' } },
    bestEffortsSource: 'api',
  });
  const payload = await encodeAggregate(agg);
  assert.match(payload, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(await decodeAggregate(payload), agg);
  await assert.rejects(decodeAggregate('nope'));
});

test('previous year: all of 2025 against 2026 so far', async () => {
  const acts = [
    run({ start_date_local: '2025-03-01T07:00:00Z', distance: 10_000, moving_time: 3_300 }),
    run({ start_date_local: '2025-05-01T07:00:00Z', distance: 3_000, moving_time: 1_000, manual: true }),
    run({ start_date_local: '2025-12-20T07:00:00Z', distance: 5_000, moving_time: 1_600 }),
    run({ start_date_local: '2025-06-01T07:00:00Z', sport_type: 'Ride', distance: 40_000 }),
    run({ start_date_local: '2026-03-01T07:00:00Z', distance: 12_000, moving_time: 3_600 }),
  ];

  const agg = buildAggregate(acts);
  assert.equal(agg.runs, 1);
  assert.deepEqual(agg.previous, {
    year: 2025, runs: 3, meters: 18_000, movingSeconds: 5_900, days: 3, paceMeters: 15_000, paceSeconds: 4_900,
    monthlyMeters: [0, 0, 10_000, 0, 3_000, 0, 0, 0, 0, 0, 0, 5_000],
  });
  const c = deriveStats(agg).comparison!;
  assert.equal(c.meters.previous, 18_000);
  assert.ok(Math.abs(c.meters.change! - (12_000 / 18_000 - 1)) < 1e-9);
  assert.equal(c.pace.previous, 4_900 / 15);
  const es = format(deriveStats(agg), 'es').rows;
  assert.equal(es.find((r) => r.key === 'vs.distance')!.value, '−33% · 18 km en 2025');
  assert.equal(es.find((r) => r.key === 'vs.distance')!.note, 'Todo 2025 contra tu 2026 hasta hoy');
  assert.equal(format(deriveStats(agg), 'en').rows.find((r) => r.key === 'vs.runs')!.value, '−67% · 3 in 2025');

  assert.deepEqual(await decodeAggregate(await encodeAggregate(agg)), agg);

  const only2026 = buildAggregate([acts[4]!]);
  assert.equal(only2026.previous, null);
  assert.equal(deriveStats(only2026).comparison, null);
});

test('heatmap: crops to where two or more routes went, ignoring one-off runs in the zone', () => {
  const home = loop(19.4, -99.15, 0.01);
  const once = loop(19.52, -99.02, 0.01); // ~18 km away, inside the 25 km zone, run once
  const routes = [
    ...[1, 2, 3].map(() => ({ polyline: encodePolyline(home), start: home[0], meters: 5_000 })),
    { polyline: encodePolyline(once), start: once[0], meters: 5_000 },
  ];
  const lit = (h: ReturnType<typeof buildHeatmap>) => fromBase64(h!.cells).filter((c) => c > 0).length;
  const cropped = buildHeatmap(routes);
  const whole = buildHeatmap(routes, { minRoutes: 1 });
  // Cropped, the home loop fills the frame: far more lit cells, and the one-off run is out.
  assert.ok(lit(cropped) > lit(whole) * 3, `${lit(cropped)} vs ${lit(whole)}`);
  // A single run (no cell crossed twice) keeps the whole zone.
  assert.ok(buildHeatmap([routes[0]!]));
});

test('fun facts: favorite weekday line and kudos per run', () => {
  // 2026-03-07 and 2026-03-14 are Saturdays; 2026-03-10 is a Tuesday.
  const agg = buildAggregate([
    run({ start_date_local: '2026-03-07T07:00:00Z', kudos_count: 12 }),
    run({ start_date_local: '2026-03-14T07:00:00Z', kudos_count: 6 }),
    run({ start_date_local: '2026-03-10T07:00:00Z', kudos_count: 0 }),
  ]);
  const es = funFacts(deriveStats(agg), 'es');
  assert.deepEqual(es.weekday, { name: 'Sábado', runs: '2 carreras', line: 'Sábado de tirada larga y desayuno bien ganado.' });
  assert.equal(es.kudos.total, '18');
  assert.equal(es.kudos.perRun, 'unos 6 por carrera');
  assert.equal(es.kudos.line, 'Tu gente te sigue el paso.');
  const en = funFacts(deriveStats(agg), 'en');
  assert.equal(en.weekday!.name, 'Saturday');
  assert.equal(en.kudos.perRun, 'about 6 per run');

  const none = funFacts(deriveStats(buildAggregate([run({ start_date_local: '2026-03-10T07:00:00Z', kudos_count: 0 })])), 'en');
  assert.equal(none.kudos.perRun, null);
  assert.equal(none.kudos.line, 'No kudos… yet. Your running club is waiting.');
});

test('places: a big city absorbs its boroughs; aggregate keeps names and counts only', async () => {
  // Synthetic city table on a made-up grid (not real places).
  const rows: CityRow[] = [
    ['Big City', 'MX', 100_000, 100_000, 9_000_000],
    ['Borough', 'MX', 100_800, 100_000, 400_000], // ~9 km from the center: inside Big City's reach
    ['Small Town', 'BE', 300_000, 300_000, 120_000],
    ['Village Edge', 'BE', 300_200, 300_000, 20_000], // ~2 km from Small Town
  ];
  const at = cityFinder(rows);
  assert.deepEqual(at(10.08, 10), { name: 'Big City', country: 'MX' });
  assert.deepEqual(at(30.02, 30), { name: 'Small Town', country: 'BE' });
  assert.equal(at(Number.NaN, 0), null);

  const agg = buildAggregate(
    [
      run({ start_date_local: '2026-02-01T07:00:00Z', start_latlng: [10.08, 10] }),
      run({ start_date_local: '2026-01-10T07:00:00Z', start_latlng: [10, 10.01] }),
      run({ start_date_local: '2026-08-15T07:00:00Z', start_latlng: [30.02, 30] }),
      run({ start_date_local: '2026-03-03T07:00:00Z', sport_type: 'VirtualRun', start_latlng: [] }),
    ],
    { cityAt: at, heatmap: false },
  );
  assert.deepEqual(agg.cities, [
    { name: 'Big City', country: 'MX', runs: 2, firstMonth: 0 },
    { name: 'Small Town', country: 'BE', runs: 1, firstMonth: 7 },
  ]);
  assert.ok(!JSON.stringify(agg.cities).includes('10.08'), 'no coordinates in the aggregate');
  assert.deepEqual((await decodeAggregate(await encodeAggregate(agg))).cities, agg.cities);

  const es = placeFacts(agg.cities, 'es')!;
  assert.equal(es.headline, '2 ciudades · 2 países');
  assert.deepEqual(es.top[1], { name: 'Small Town', country: 'Bélgica', code: 'BE', runs: '1 carrera', since: 'desde agosto' });
  assert.equal(placeFacts(agg.cities, 'en')!.top[0]!.since, 'since January');
  assert.equal(placeFacts([], 'en'), null);
});

test('share cards: km ↔ mi, pace, dates, best month (ties go to the latest) and empty months', () => {
  const agg = buildAggregate([
    run({ start_date_local: '2026-02-10T07:00:00Z', distance: 21_097, moving_time: 7_200 }),
    run({ start_date_local: '2026-05-03T07:00:00Z', distance: 21_097, moving_time: 7_000 }),
    run({ start_date_local: '2026-04-26T07:00:00Z', distance: 42_900, moving_time: 15_000 }),
    run({ start_date_local: '2026-04-27T07:00:00Z', distance: 1_000, moving_time: 300 }),
  ], { heatmap: false });
  // April = 43.9 km, the only month above the Feb/May tie.
  const es = cardNumbers(deriveStats(agg), 'es');
  assert.equal(es.unit, 'km');
  assert.equal(es.total, '86');
  assert.equal(es.runs, '4');
  assert.equal(es.hours, '8');
  assert.equal(es.bestMonth, 3);
  assert.equal(es.monthly[0], 0);
  assert.equal(es.longest, '42.9');
  assert.equal(es.longestDate, '26 de abril');
  assert.equal(es.daysInYear, 365);
  assert.match(es.pace!, /^\d+:\d\d$/);
  const en = cardNumbers(deriveStats(agg), 'en');
  assert.equal(en.unit, 'mi');
  assert.equal(en.total, '53');
  assert.equal(en.longest, '26.7');
  assert.equal(en.longestDate, 'April 26');

  const tie = buildAggregate([
    run({ start_date_local: '2026-02-10T07:00:00Z', distance: 10_000 }),
    run({ start_date_local: '2026-05-03T07:00:00Z', distance: 10_000 }),
  ], { heatmap: false });
  assert.equal(cardNumbers(deriveStats(tie), 'es').bestMonth, 4, 'tie → most recent month');
  assert.equal(cardNumbers(deriveStats(buildAggregate([], { heatmap: false })), 'es').bestMonth, null);
});
