/** Site footer, same pattern as www.w3runn3rs.com. */
import Link from 'next/link';
import type { Locale } from '@werunners/core';
import { CONTACT_EMAIL, MARKETING_URL } from '@/lib/site';
import { FarcasterIcon, InstagramIcon, StravaIcon, XIcon } from './SocialIcons';

const SOCIAL = [
  { name: 'X', href: 'https://x.com/w3runn3rs', icon: <XIcon size={18} /> },
  { name: 'Instagram', href: 'https://www.instagram.com/w3runn3rs', icon: <InstagramIcon size={18} /> },
  { name: 'Farcaster', href: 'https://farcaster.xyz/w3runn3rs', icon: <FarcasterIcon size={18} /> },
  { name: 'Strava', href: 'https://www.strava.com/clubs/runn3rs', icon: <StravaIcon size={18} /> },
];

export function Footer({ locale }: { locale: Locale }) {
  const es = locale === 'es';
  return (
    <footer className="site-footer">
      <div className="site-wrap">
        <div className="site-footer__top">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/werunners-logo-white.svg" alt="We Runners" width={60} height={40} />
              <span aria-hidden style={{ width: 1, height: 36, background: '#1e3d7a' }} />
              {/* Official "Powered by Strava" logo (Strava Brand Guidelines). */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/strava/api_logo_pwrdBy_strava_stack_white.svg" alt="Powered by Strava" width={110} height={38} />
            </div>
            <p className="site-muted" style={{ margin: '12px 0 0', maxWidth: 320 }}>
              {es ? 'El hub global de clubes de running.' : 'The global hub for running clubs.'}
              <br />
              {es ? 'Elige tu club, ¡hazlo valer!' : 'Pick your running club, make it count!'}
            </p>
          </div>
          <div className="site-footer__social">
            {SOCIAL.map((s) => (
              <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name}>
                {s.icon}
              </a>
            ))}
          </div>
        </div>
        <div className="site-footer__bottom">
          <p style={{ margin: 0 }}>© 2026 We Runners</p>
          <div className="site-footer__links">
            <Link href="/privacy">{es ? 'Privacidad' : 'Privacy'}</Link>
            <span aria-hidden>·</span>
            <Link href="/terms">{es ? 'Términos' : 'Terms'}</Link>
            <span aria-hidden>·</span>
            <Link href={`/${locale}/support`}>{es ? 'Ayuda' : 'Help'}</Link>
            <span aria-hidden>·</span>
            <a href={MARKETING_URL}>w3runn3rs.com</a>
            <span aria-hidden>·</span>
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
