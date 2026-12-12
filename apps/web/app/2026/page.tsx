import { redirect } from 'next/navigation';
import { Story } from '@/components/Story';
import { getLocale } from '@/lib/locale';
import { readSession } from '@/lib/session';

/** Personal page behind Strava login: never indexed. */
export const metadata = { title: 'Your 2026 · We Runners 2026 Stats', robots: { index: false, follow: false } };

/** Loader and story cards. `?demo=1` (development only) uses made-up data. */
export default async function YearPage({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  const demo = process.env.NODE_ENV !== 'production' && (await searchParams).demo === '1';
  if (!demo && !(await readSession())) redirect('/');
  return <Story demo={demo} initialLocale={await getLocale()} />;
}
