'use client';
import { useRouter } from 'next/navigation';
import type { Locale } from '@werunners/core';
import { track } from '@/lib/analytics';

/** Pages with the language in the URL (/es/support): where to go, and each anchor in the other language. */
export type LangSwitch = { path: string; anchors: Record<string, string> };

/** Switches ES/EN: saves the choice for a year and re-renders the page (or goes to the other language's URL). */
export function LangToggle({ locale, switchTo }: { locale: Locale; switchTo?: LangSwitch }) {
  const router = useRouter();
  const other: Locale = locale === 'es' ? 'en' : 'es';
  return (
    <button
      type="button"
      className="site-header__link site-header__lang"
      onClick={() => {
        track('language_change', { from: locale, to: other });
        document.cookie = `wr_lang=${other}; path=/; max-age=31536000; samesite=lax`;
        if (switchTo) {
          const hash = decodeURIComponent(window.location.hash.slice(1));
          const anchor = switchTo.anchors[hash];
          router.push(`${switchTo.path}${anchor ? `#${anchor}` : ''}`);
        } else router.refresh();
      }}
      aria-label={other === 'en' ? 'Switch to English' : 'Cambiar a español'}
    >
      {other.toUpperCase()}
    </button>
  );
}
