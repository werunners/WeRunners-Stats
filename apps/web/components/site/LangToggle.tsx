'use client';
import { useRouter } from 'next/navigation';
import type { Locale } from '@werunners/core';

/** Switches ES/EN: saves the choice for a year and re-renders the page. */
export function LangToggle({ locale }: { locale: Locale }) {
  const router = useRouter();
  const other: Locale = locale === 'es' ? 'en' : 'es';
  return (
    <button
      type="button"
      className="site-header__link site-header__lang"
      onClick={() => {
        document.cookie = `wr_lang=${other}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
      }}
      aria-label={other === 'en' ? 'Switch to English' : 'Cambiar a español'}
    >
      {other.toUpperCase()}
    </button>
  );
}
