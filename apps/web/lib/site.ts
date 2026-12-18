/** Public domain. Change it here only. */
export const SITE_HOST = 'stats.w3runn3rs.com';
export const SITE_URL = `https://${SITE_HOST}`;
/** The We Runners platform; the promo card links here with campaign tags only (no personal data). */
export const appUrl = (medium: 'header' | 'home') =>
  `https://app.w3runn3rs.com/?utm_source=stats&utm_medium=${medium}&utm_campaign=2026_stats`;
/** Promo card link: the campaign is the promo id so clicks can be matched on the app side. */
export const promoUrl = (promoId: string) =>
  `https://app.w3runn3rs.com/?utm_source=stats&utm_medium=promo_card&utm_campaign=${promoId}`;
export const APP_HOST = 'app.w3runn3rs.com';

export type ShareSource = 'x' | 'facebook' | 'linkedin' | 'farcaster' | 'instagram' | 'share_sheet';
/** Link that travels with a shared card, so GA4 can tell which network and which card brought the visit. */
export const shareUrl = (source: ShareSource, cardId: string) =>
  `${SITE_URL}/?utm_source=${source}&utm_medium=social_share&utm_campaign=2026_stats&utm_content=${cardId}`;
/** GA4 measurement ID (property We_Stats, its own web stream). Events go through lib/analytics.ts. */
export const GA_ID = 'G-DVMBC7LE4W';
/** Date of the current /terms and /privacy. Changing it asks returning athletes to accept again. */
export const TERMS_VERSION = '2026-12-12';
export const TERMS_COOKIE = 'wr_terms';
export const MARKETING_URL = 'https://www.w3runn3rs.com';
export const CONTACT_EMAIL = 'run@w3runn3rs.com';
export const DATA_EMAIL = 'data@w3runn3rs.com';
/** Shown on /support (the Strava application points there). */
export const SUPPORT_EMAIL = CONTACT_EMAIL;
export const SITE_NAME = 'We Runners';
export const PRODUCT_NAME = '2026 Stats';
export const YEAR = 2026;

/** Brand tokens (spec §10.1). */
export const BRAND = {
  navy: '#11326E',
  navyDeep: '#0A1E41',
  blue: '#2A5090',
  blueAlt: '#1E4A9A',
  neon: '#63F807',
  offWhite: '#FDF9F9',
  surface: '#EDF1FB',
  line: '#C2C2C2',
  /** Grid scale: empty → highest. */
  levels: ['#E3E8F2', '#B9C8E8', '#7C9BD6', '#2A5090', '#11326E'],
} as const;
