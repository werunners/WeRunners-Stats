'use client';
/** Site header, same pattern as www.w3runn3rs.com: transparent over the hero, navy once you scroll. */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Locale } from '@werunners/core';
import { MARKETING_URL } from '@/lib/site';

const withUtm = (url: string) => `${url}?utm_source=stats&utm_medium=header&utm_campaign=2026_stats`;
import { LangToggle, type LangSwitch } from './LangToggle';

export function Header({ locale, switchTo }: { locale: Locale; switchTo?: LangSwitch }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const es = locale === 'es';
  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
      <div className="site-wrap site-header__row">
        <Link href="/" className="site-header__brand" aria-label="We Runners 2026 Stats">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/werunners-logo-white.svg" alt="" width={48} height={32} />
          <span>We Runners</span>
        </Link>
        <nav className="site-header__nav">
          {/* Same links as www.w3runn3rs.com. */}
          <a href={withUtm('https://app.w3runn3rs.com/leaderboard')} className="site-header__link hide-sm">Leaderboard</a>
          <a href={withUtm(`${MARKETING_URL}/${locale}/events`)} className="site-header__link hide-sm">{es ? 'Eventos' : 'Events'}</a>
          <a href={withUtm(`${MARKETING_URL}/${locale}/blog`)} className="site-header__link hide-sm">Blog</a>
          <LangToggle locale={locale} switchTo={switchTo} />
        </nav>
      </div>
    </header>
  );
}
