/**
 * Display layer: ES = metric (km, m, min/km), EN = imperial (mi, ft, min/mi).
 * The aggregate and WrappedStats stay in meters and seconds; conversion
 * happens only here (spec §1). Copy is written for runners (spec §10.1).
 */
import type { BestEffortKey, TimeSlot, WrappedStats } from './types.ts';
import type { CityVisit } from './places.ts';
import { BEST_EFFORT_KEYS } from './types.ts';
import { equivalence, type Locale } from './equivalences.ts';

export type { Locale };

export const METERS_PER_MILE = 1609.344;
export const METERS_PER_FOOT = 0.3048;

const nf = (locale: Locale, digits = 0) =>
  new Intl.NumberFormat(locale === 'es' ? 'es-MX' : 'en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export function fmtNumber(n: number, locale: Locale, digits = 0): string {
  return nf(locale, digits).format(n);
}

/** 42,195 m → "42.2 km" / "26.2 mi". */
export function fmtDistance(meters: number, locale: Locale, digits = 1): string {
  return locale === 'es'
    ? `${fmtNumber(meters / 1000, locale, digits)} km`
    : `${fmtNumber(meters / METERS_PER_MILE, locale, digits)} mi`;
}

/** 1,000 m → "1,000 m" / "3,281 ft". */
export function fmtElevation(meters: number, locale: Locale): string {
  return locale === 'es' ? `${fmtNumber(meters, locale)} m` : `${fmtNumber(meters / METERS_PER_FOOT, locale)} ft`;
}

function clock(totalSeconds: number): string {
  const s = Math.round(totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/** Race time: "21:34" under an hour, "1:42:10" from an hour on. */
export const fmtDuration = clock;

/** s/km → "5:12 min/km" / "8:22 min/mi". */
export function fmtPace(secondsPerKm: number, locale: Locale): string {
  return locale === 'es' ? `${clock(secondsPerKm)} min/km` : `${clock(secondsPerKm * (METERS_PER_MILE / 1000))} min/mi`;
}

const MONTHS: Record<Locale, string[]> = {
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const WEEKDAYS: Record<Locale, string[]> = {
  es: ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'],
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
};
const SLOTS: Record<Locale, Record<TimeSlot, string>> = {
  es: { earlyMorning: 'madrugada', morning: 'mañana', midday: 'mediodía', afternoon: 'tarde', night: 'noche' },
  en: { earlyMorning: 'early morning', morning: 'morning', midday: 'midday', afternoon: 'afternoon', night: 'night' },
};

export const monthName = (month: number, locale: Locale) => MONTHS[locale][month]!;
export const weekdayName = (weekday: number, locale: Locale) => WEEKDAYS[locale][weekday]!;
export const slotName = (slot: TimeSlot, locale: Locale) => SLOTS[locale][slot];

const parts = (iso: string) => ({ month: Number(iso.slice(5, 7)) - 1, day: Number(iso.slice(8, 10)) });

/** "14 de marzo" / "March 14". */
export function fmtDate(iso: string, locale: Locale): string {
  const { month, day } = parts(iso);
  return locale === 'es' ? `${day} de ${monthName(month, locale)}` : `${monthName(month, locale)} ${day}`;
}

/** "12 al 18 de mayo" / "May 12–18"; across months "28 de abril al 4 de mayo" / "April 28 – May 4". */
export function fmtRange(start: string, end: string, locale: Locale): string {
  const a = parts(start);
  const b = parts(end);
  if (locale === 'es') {
    return a.month === b.month ? `${a.day} al ${b.day} de ${monthName(b.month, 'es')}` : `${fmtDate(start, 'es')} al ${fmtDate(end, 'es')}`;
  }
  return a.month === b.month ? `${monthName(a.month, 'en')} ${a.day}–${b.day}` : `${fmtDate(start, 'en')} – ${fmtDate(end, 'en')}`;
}

/** "7 am" in both languages. */
export function fmtHour(hour: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h} ${hour < 12 ? 'am' : 'pm'}`;
}

export const BEST_EFFORT_LABELS: Record<Locale, Record<BestEffortKey, string>> = {
  es: { '5k': '5K', '10k': '10K', half: '21K', marathon: '42K' },
  en: { '5k': '5K', '10k': '10K', half: 'Half', marathon: 'Marathon' },
};

export interface Row {
  key: string;
  label: string;
  /** null = no data: the line is not printed (spec §11). */
  value: string | null;
  note?: string;
}

const T = {
  es: {
    runs: 'Actividades', distance: 'Kilómetros', bestTimes: 'Mejores tiempos', goal: 'Tu reto 2027', pending: 'Calculando…',
    runsPerMonth: 'Actividades por mes', distancePerMonth: 'Km por mes', heatmap: 'Tu mapa de calor',
    hours: 'Horas corriendo', elevation: 'Desnivel acumulado', equivalent: 'Equivalencia', days: 'Días corriendo',
    weekStreak: 'Racha de semanas', dayStreak: 'Racha de días', bestMonth: 'Mejor mes', bestWeek: 'Mejor semana',
    longest: 'Actividad más larga', pace: 'Ritmo promedio', trend: 'Evolución del ritmo', byDistance: 'Por distancia',
    favorite: 'Hora y día favoritos', stopped: 'Tiempo detenido', steps: 'Pasos estimados', kudos: 'Kudos recibidos',
    starts: 'Puntos de salida distintos', rest: 'Descanso más largo', prs: 'PRs del año', races: 'Competencias',
    firstLast: 'Primera y última actividad',
    whenTitle: '¿Cuándo sales a correr?', yearTitle: 'Tu año, día por día',
  },
  en: {
    runs: 'Runs', distance: 'Miles', bestTimes: 'Best times', goal: 'Your 2027 goal', pending: 'Calculating…',
    runsPerMonth: 'Runs per month', distancePerMonth: 'Miles per month', heatmap: 'Your heatmap',
    hours: 'Hours running', elevation: 'Elevation gain', equivalent: 'Equivalent', days: 'Days running',
    weekStreak: 'Week streak', dayStreak: 'Day streak', bestMonth: 'Best month', bestWeek: 'Best week',
    longest: 'Longest run', pace: 'Average pace', trend: 'Pace trend', byDistance: 'By distance',
    favorite: 'Favorite time and day', stopped: 'Time stopped', steps: 'Estimated steps', kudos: 'Kudos received',
    starts: 'Starting points', rest: 'Longest break', prs: 'PRs this year', races: 'Races',
    firstLast: 'First and last run',
    whenTitle: 'When do you run?', yearTitle: 'Your year, day by day',
  },
} as const;

const BUCKET_LABELS: Record<Locale, string[]> = {
  es: ['< 5 km', '5–10 km', '10–21 km', '21–42 km', '42+ km'],
  en: ['< 3 mi', '3–6 mi', '6–13 mi', '13–26 mi', '26+ mi'],
};

export interface Formatted {
  locale: Locale;
  rows: Row[];
  grids: {
    when: { title: string; peak: string | null; weekdays: string[]; hours: string[] };
    year: { title: string; peak: string | null };
  };
}

export function format(stats: WrappedStats, locale: Locale): Formatted {
  const t = T[locale];
  const es = locale === 'es';
  const n = (v: number, d = 0) => fmtNumber(v, locale, d);
  const dist = (m: number, d = 1) => fmtDistance(m, locale, d);
  const plural = (v: number, one: string, many: string) => `${n(v)} ${v === 1 ? one : many}`;
  const daysWord = (v: number) => plural(v, es ? 'día' : 'day', es ? 'días' : 'days');
  const toUnit = (m: number) => (es ? m / 1000 : m / METERS_PER_MILE);

  const rows: Row[] = [];
  const row = (key: string, label: string, value: string | null, note?: string) => rows.push({ key, label, value, ...(note ? { note } : {}) });

  // §4
  row('runs', t.runs, n(stats.runs));
  row('distance', t.distance, n(toUnit(stats.meters)));
  const anyBest = BEST_EFFORT_KEYS.some((k) => stats.bestEfforts[k]);
  for (const key of BEST_EFFORT_KEYS) {
    const e = stats.bestEfforts[key];
    const label = `${t.bestTimes} · ${BEST_EFFORT_LABELS[locale][key]}`;
    if (e) row(`best.${key}`, label, fmtDuration(e.seconds), fmtDate(e.date, locale));
    else if (stats.bestEffortsSource === 'pending') row(`best.${key}`, label, null, t.pending);
    else row(`best.${key}`, label, anyBest ? '—' : null, anyBest ? t.goal : undefined);
  }
  row('runsPerMonth', t.runsPerMonth, stats.monthlyRuns.map((v) => n(v)).join(' · '));
  row('distancePerMonth', t.distancePerMonth, stats.monthlyMeters.map((m) => n(toUnit(m))).join(' · '));

  // §7
  row('hours', t.hours, n(stats.movingSeconds / 3600));
  const everests = n(stats.everests, 1);
  row('elevation', t.elevation, fmtElevation(stats.elevationMeters, locale), es ? `= ${everests} Everest` : `= ${everests} ${stats.everests === 1 ? 'Everest' : 'Everests'}`);
  row('equivalent', t.equivalent, equivalence(stats.meters, locale).text);
  row('days', t.days, n(stats.daysRunning));
  row('weekStreak', t.weekStreak, stats.weekStreak && plural(stats.weekStreak.weeks, es ? 'semana' : 'week', es ? 'semanas' : 'weeks'),
    stats.weekStreak ? fmtRange(stats.weekStreak.start, stats.weekStreak.end, locale) : undefined);
  row('dayStreak', t.dayStreak, stats.dayStreak && daysWord(stats.dayStreak.days),
    stats.dayStreak ? fmtRange(stats.dayStreak.start, stats.dayStreak.end, locale) : undefined);
  row('bestMonth', t.bestMonth, stats.bestMonth && `${monthName(stats.bestMonth.month, locale)}, ${dist(stats.bestMonth.meters, 0)}`);
  row('bestWeek', t.bestWeek, stats.bestWeek && `${fmtRange(stats.bestWeek.start, stats.bestWeek.end, locale)}, ${dist(stats.bestWeek.meters, 0)}`);
  row('longest', t.longest, stats.longestRun && dist(stats.longestRun.meters), stats.longestRun ? fmtDate(stats.longestRun.date, locale) : undefined);
  row('pace', t.pace, stats.paceSecondsPerKm === null ? null : fmtPace(stats.paceSecondsPerKm, locale));
  if (stats.paceTrend) {
    const perUnit = Math.abs(stats.paceTrend.delta) * (es ? 1 : METERS_PER_MILE / 1000);
    const faster = stats.paceTrend.delta >= 0;
    const same = Math.round(perUnit) === 0;
    row('trend', t.trend, same
      ? (es ? 'Mismo ritmo' : 'Same pace')
      : es
        ? `${n(perUnit)} s/km más ${faster ? 'rápido' : 'lento'}`
        : `${n(perUnit)} s/mi ${faster ? 'faster' : 'slower'}`,
      es ? 'enero–marzo vs. octubre–diciembre' : 'January–March vs. October–December');
  } else row('trend', t.trend, null);
  row('byDistance', t.byDistance, stats.distanceBuckets.map((c, i) => `${BUCKET_LABELS[locale][i]}: ${n(c)}`).join(' · '));
  row('favorite', t.favorite,
    stats.favoriteSlot && stats.favoriteWeekday
      ? `${slotName(stats.favoriteSlot.slot, locale)}, ${weekdayName(stats.favoriteWeekday.weekday, locale)}`
      : null);
  const stoppedHours = n(stats.stoppedSeconds / 3600);
  row('stopped', t.stopped, stats.stoppedSeconds > 0 ? (es ? `${stoppedHours} horas` : `${stoppedHours} hours`) : null,
    es ? 'esperando semáforos' : 'waiting at traffic lights');
  row('steps', t.steps, stats.steps && `${es ? 'aprox.' : 'approx.'} ${n(stats.steps.steps)}`,
    stats.steps ? (es ? `en ${n(stats.steps.runs)} actividades con cadencia` : `from ${n(stats.steps.runs)} runs with cadence`) : undefined);
  row('kudos', t.kudos, n(stats.kudos));
  row('starts', t.starts, stats.startCells ? n(stats.startCells) : null);
  row('rest', t.rest, stats.longestBreak && daysWord(stats.longestBreak.days),
    stats.longestBreak ? fmtRange(stats.longestBreak.start, stats.longestBreak.end, locale) : undefined);
  row('prs', t.prs, n(stats.prs));
  row('races', t.races, stats.races ? n(stats.races) : null);
  row('firstLast', t.firstLast, stats.firstRun && stats.lastRun ? `${fmtDate(stats.firstRun, locale)} · ${fmtDate(stats.lastRun, locale)}` : null);

  // §7.3: this year vs the previous one.
  const c = stats.comparison;
  if (c) {
    const y = c.year;
    const period = es ? `Todo ${y} contra tu ${stats.year} hasta hoy` : `All of ${y} vs. your ${stats.year} so far`;
    const pct = (change: number | null) => {
      if (change === null) return null;
      const v = Math.round(change * 100);
      return v === 0 ? (es ? 'igual' : 'same') : `${v > 0 ? '+' : '−'}${n(Math.abs(v))}%`;
    };
    const vs = (key: string, label: string, cmp: { previous: number; change: number | null }, prevText: string) => {
      const p = pct(cmp.change);
      row(`vs.${key}`, `${label} vs. ${y}`, p && (es ? `${p} · ${prevText} en ${y}` : `${p} · ${prevText} in ${y}`), period);
    };
    vs('distance', es ? 'Kilómetros' : 'Miles', c.meters, `${n(toUnit(c.meters.previous))} ${es ? 'km' : 'mi'}`);
    vs('runs', es ? 'Actividades' : 'Runs', c.runs, n(c.runs.previous));
    vs('hours', es ? 'Horas corriendo' : 'Hours running', c.movingSeconds, n(c.movingSeconds.previous / 3600));
    vs('days', es ? 'Días corriendo' : 'Days running', c.days, n(c.days.previous));
    const { current, previous } = c.pace;
    let paceText: string | null = null;
    if (current !== null && previous !== null) {
      const diff = Math.round(Math.abs(previous - current) * (es ? 1 : METERS_PER_MILE / 1000));
      const faster = current <= previous;
      const head = diff === 0
        ? (es ? 'Mismo ritmo' : 'Same pace')
        : es ? `${n(diff)} s/km más ${faster ? 'rápido' : 'lento'}` : `${n(diff)} s/mi ${faster ? 'faster' : 'slower'}`;
      paceText = `${head} · ${fmtPace(previous, locale)} ${es ? 'en' : 'in'} ${y}`;
    }
    row('vs.pace', `${es ? 'Ritmo promedio' : 'Average pace'} vs. ${y}`, paceText, period);
  }

  const peak = stats.peak;
  return {
    locale,
    rows,
    grids: {
      when: {
        title: t.whenTitle,
        peak: peak
          ? es
            ? `Tu momento favorito: ${weekdayName(peak.weekday, locale)}, ${fmtHour(peak.hour)}`
            : `Your favorite time: ${weekdayName(peak.weekday, locale)}, ${fmtHour(peak.hour)}`
          : null,
        weekdays: WEEKDAYS[locale].map((d) => d.slice(0, 3)),
        hours: Array.from({ length: 24 }, (_, h) => fmtHour(h)),
      },
      year: {
        title: t.yearTitle,
        peak: stats.bestWeek
          ? `${t.bestWeek}: ${fmtRange(stats.bestWeek.start, stats.bestWeek.end, locale)}, ${dist(stats.bestWeek.meters, 0)}`
          : null,
      },
    },
  };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- Fun facts (card 5): fixed templates, ES/EN ---------- */

/** One line per favorite weekday (index 0 = Monday). */
const WEEKDAY_LINES: Record<Locale, string[]> = {
  es: [
    'Empiezas la semana como se debe: corriendo.',
    'Nadie sospecha de un martes. Tú sí.',
    'Mitad de semana, kilómetros completos.',
    'El jueves ya huele a fin de semana y tú ya vas corriendo.',
    'Mientras otros planean el fin de semana, tú ya sudaste.',
    'Sábado de tirada larga y desayuno bien ganado.',
    'Domingo: el día oficial de la tirada larga.',
  ],
  en: [
    'You start the week the right way: running.',
    'Nobody suspects a Tuesday. You do.',
    'Midweek, full miles.',
    'Thursday already smells like the weekend, and you are already running.',
    'While others plan the weekend, you already broke a sweat.',
    'Saturday long run, well-earned breakfast.',
    'Sunday: the official long-run day.',
  ],
};

export interface FunFacts {
  weekday: { name: string; runs: string; line: string } | null;
  kudos: { total: string; perRun: string | null; line: string };
}

export function funFacts(stats: WrappedStats, locale: Locale): FunFacts {
  const es = locale === 'es';
  const fav = stats.favoriteWeekday;
  const weekday = fav && {
    name: es ? cap(weekdayName(fav.weekday, locale)) : weekdayName(fav.weekday, locale),
    runs: es ? `${fmtNumber(fav.runs, locale)} ${fav.runs === 1 ? 'carrera' : 'carreras'}` : `${fmtNumber(fav.runs, locale)} ${fav.runs === 1 ? 'run' : 'runs'}`,
    line: WEEKDAY_LINES[locale][fav.weekday]!,
  };
  const avg = stats.runs ? stats.kudos / stats.runs : 0;
  // One decimal under 10 ("2.5"), none when it is whole or larger ("6", "14").
  const perRun = fmtNumber(avg, locale, avg < 10 && Math.round(avg * 10) % 10 !== 0 ? 1 : 0);
  const line =
    stats.kudos === 0
      ? es ? 'Ningún kudo… todavía. Tu running club te está esperando.' : 'No kudos… yet. Your running club is waiting.'
      : avg >= 10
        ? es ? 'Tienes club de fans.' : 'You have a fan club.'
        : avg >= 3
          ? es ? 'Tu gente te sigue el paso.' : 'Your people keep up with you.'
          : es ? 'Pocos, pero sinceros.' : 'Few, but heartfelt.';
  return {
    weekday,
    kudos: {
      total: fmtNumber(stats.kudos, locale),
      perRun: stats.kudos ? (es ? `unos ${perRun} por carrera` : `about ${perRun} per run`) : null,
      line,
    },
  };
}

/* ---------- Places: cities and countries (fun facts card) ---------- */

export interface PlaceFacts {
  /** "8 ciudades · 6 países" / "8 cities · 6 countries" */
  headline: string;
  /** Most-run cities first. */
  top: { name: string; country: string; code: string; runs: string; since: string }[];
}

function countryName(code: string, locale: Locale): string {
  try {
    return new Intl.DisplayNames([locale === 'es' ? 'es-MX' : 'en'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Fixed templates over the city tally; null when no run has a start point. */
export function placeFacts(cities: readonly CityVisit[], locale: Locale, limit = 3): PlaceFacts | null {
  if (!cities.length) return null;
  const es = locale === 'es';
  const countries = new Set(cities.map((c) => c.country)).size;
  const n = (v: number, one: string, many: string) => `${fmtNumber(v, locale)} ${v === 1 ? one : many}`;
  const headline = es
    ? `${n(cities.length, 'ciudad', 'ciudades')} · ${n(countries, 'país', 'países')}`
    : `${n(cities.length, 'city', 'cities')} · ${n(countries, 'country', 'countries')}`;
  const top = cities.slice(0, limit).map((c) => ({
    name: c.name,
    country: countryName(c.country, locale),
    code: c.country,
    runs: es ? n(c.runs, 'carrera', 'carreras') : n(c.runs, 'run', 'runs'),
    since: `${es ? 'desde' : 'since'} ${es ? monthName(c.firstMonth, locale) : cap(monthName(c.firstMonth, locale))}`,
  }));
  return { headline, top };
}

/* ---------- Share cards (fase 2): numbers already in the locale's units ---------- */

export interface CardNumbers {
  /** "1,231" (km) / "765" (mi), no decimals. */
  total: string;
  unit: 'km' | 'mi';
  runs: string;
  /** Moving time in whole hours. */
  hours: string;
  /** "6:28" per km / "10:24" per mi; null without timed runs. */
  pace: string | null;
  /** 12 monthly distances in the unit, rounded (for bar heights and labels). */
  monthly: number[];
  /** The same values formatted ("1,342"). */
  monthlyText: string[];
  /** Month with the most distance (ties go to the most recent); null when every month is 0. */
  bestMonth: number | null;
  /** "42.9" in the unit, or null. */
  longest: string | null;
  /** "26 de abril" / "April 26". */
  longestDate: string | null;
  daysRunning: string;
  daysInYear: number;
}

export function cardNumbers(stats: WrappedStats, locale: Locale): CardNumbers {
  const es = locale === 'es';
  const toUnit = (m: number) => (es ? m / 1000 : m / METERS_PER_MILE);
  const monthly = stats.monthlyMeters.map((m) => Math.round(toUnit(m)));
  let bestMonth: number | null = null;
  stats.monthlyMeters.forEach((m, i) => {
    if (m > 0 && (bestMonth === null || m >= stats.monthlyMeters[bestMonth]!)) bestMonth = i;
  });
  const y = stats.year;
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  return {
    total: fmtNumber(toUnit(stats.meters), locale),
    unit: es ? 'km' : 'mi',
    runs: fmtNumber(stats.runs, locale),
    hours: fmtNumber(Math.round(stats.movingSeconds / 3600), locale),
    pace: stats.paceSecondsPerKm === null ? null : clock(stats.paceSecondsPerKm * (es ? 1 : METERS_PER_MILE / 1000)),
    monthly,
    monthlyText: monthly.map((v) => fmtNumber(v, locale)),
    bestMonth,
    longest: stats.longestRun ? fmtNumber(toUnit(stats.longestRun.meters), locale, 1) : null,
    longestDate: stats.longestRun ? fmtDate(stats.longestRun.date, locale) : null,
    daysRunning: fmtNumber(stats.daysRunning, locale),
    daysInYear: leap ? 366 : 365,
  };
}
