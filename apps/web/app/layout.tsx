import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Space_Grotesk } from 'next/font/google';
import { getLocale } from '@/lib/locale';
import { BRAND, GTM_ID, PRODUCT_NAME, SITE_NAME, SITE_URL } from '@/lib/site';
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
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: BRAND.navyDeep, colorScheme: 'dark' };

const loadGtm = process.env.NODE_ENV === 'production';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale === 'es' ? 'es-MX' : 'en'} className={display.variable}>
      <body>
        {loadGtm && (
          <>
            <Script id="gtm-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
dataLayer.push({'gtm.start': new Date().getTime(), event: 'gtm.js'});`}
            </Script>
            <Script src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`} strategy="afterInteractive" />
          </>
        )}
        {children}
      </body>
    </html>
  );
}
