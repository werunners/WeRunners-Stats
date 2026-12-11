/**
 * Equivalence sentence for the front of the packaging (spec §7.1). Fixed rules,
 * no AI: whole marathons, plus the longest reference of the locale that the
 * total covers ("N times" when it covers it twice or more).
 */
export type Locale = 'es' | 'en';

export const MARATHON_METERS = 42_195;

interface Reference {
  meters: number;
  es?: string;
  en?: string;
}

/** Distances are approximate (spec §7.1: "verificar"). */
export const REFERENCES: Reference[] = [
  { meters: 130_000, es: 'de la CDMX a Puebla' },
  { meters: 540_000, es: 'de la CDMX a Guadalajara' },
  { meters: 900_000, es: 'de la CDMX a Monterrey' },
  { meters: 1_620_000, es: 'de la CDMX a Cancún' },
  { meters: 2_800_000, es: 'de la CDMX a Tijuana' },
  { meters: 365_000, en: 'from New York to Washington' },
  { meters: 1_270_000, en: 'from New York to Chicago' },
  { meters: 4_490_000, en: 'from Los Angeles to New York' },
  { meters: 40_075_000, es: 'alrededor del mundo', en: 'around the world' },
  { meters: 384_400_000, es: 'de la Tierra a la Luna', en: 'from the Earth to the Moon' },
];

export interface Equivalence {
  marathons: number;
  reference: { label: string; meters: number; times: number } | null;
  text: string | null;
}

export function equivalence(meters: number, locale: Locale): Equivalence {
  const marathons = Math.floor(meters / MARATHON_METERS);
  const candidates = REFERENCES.filter((r) => r[locale] && r.meters <= meters).sort((a, b) => b.meters - a.meters);
  const ref = candidates[0];
  const reference = ref ? { label: ref[locale]!, meters: ref.meters, times: Math.floor(meters / ref.meters) } : null;

  const nf = new Intl.NumberFormat(locale === 'es' ? 'es-MX' : 'en-US');
  const m =
    marathons > 0
      ? locale === 'es'
        ? `${nf.format(marathons)} ${marathons === 1 ? 'maratón' : 'maratones'}`
        : `${nf.format(marathons)} ${marathons === 1 ? 'marathon' : 'marathons'}`
      : null;
  const r = reference
    ? locale === 'es'
      ? `correr ${reference.times >= 2 ? `${nf.format(reference.times)} veces ` : ''}${reference.label}`
      : `running ${reference.label}${reference.times >= 2 ? ` ${nf.format(reference.times)} times` : ''}`
    : null;

  let text: string | null = null;
  if (m && r) text = locale === 'es' ? `${m}, o ${r}.` : `${m}, or ${r}.`;
  else if (m) text = `${m}.`;
  else if (r) text = `${r[0]!.toUpperCase()}${r.slice(1)}.`;
  return { marathons, reference, text };
}
