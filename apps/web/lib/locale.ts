import 'server-only';
import { cookies, headers } from 'next/headers';
import type { Locale } from '@werunners/core';

export const LOCALE_COOKIE = 'wr_lang';

/** The runner's choice (cookie) or, the first time, the browser's language. Spanish by default. */
export async function getLocale(): Promise<Locale> {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (chosen === 'es' || chosen === 'en') return chosen;
  const accept = (await headers()).get('accept-language') ?? '';
  const first = accept.split(',')[0]?.trim().toLowerCase() ?? '';
  return first.startsWith('en') ? 'en' : 'es';
}
