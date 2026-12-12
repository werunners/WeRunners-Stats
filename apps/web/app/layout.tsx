import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Space_Grotesk } from 'next/font/google';
import { Suspense } from 'react';
import { StravaEvents } from '@/components/StravaEvents';
import { getLocale } from '@/lib/locale';
import { athleteLimit } from '@/lib/strava';
import { BRAND, GA_ID, PRODUCT_NAME, SITE_NAME, SITE_URL } from '@/lib/site';
import './globals.css';

const display = Space_Grotesk({ subsets: ['latin'], weight: ['400', '500', '700'], variable: '--font-display' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `${SITE_NAME} ${PRODUCT_NAME}`,
  description: 'Connect your Strava and see your 2026 running year: distance, best times, the map of your routes and how you did against 2025.',
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: `${SITE_NAME} · Your 2026 Stats`,
    description: 'Connect your Strava and compare your running year with 2025.',
  },
  twitter: { card: 'summary_large_image', site: '@w3runn3rs' },
};

export const viewport: Viewport = { themeColor: BRAND.navyDeep, colorScheme: 'dark' };

const isDev = process.env.NODE_ENV !== 'production';
// GA4 for measurement only: no Google signals, no ad personalization (Strava API policy).
// In development every hit is flagged debug_mode so it shows in DebugView.
const gaConfig = JSON.stringify({
  allow_google_signals: false,
  allow_ad_personalization_signals: false,
  ...(isDev ? { debug_mode: true } : {}),
});

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale === 'es' ? 'es-MX' : 'en'} className={display.variable}>
      <body>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
        <Script id="ga-init" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}', ${gaConfig});`}
        </Script>
        <Suspense fallback={null}>
          <StravaEvents athleteLimit={athleteLimit()} />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
