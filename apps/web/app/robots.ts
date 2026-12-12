import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

/** Public pages are the home and the privacy policy; the rest is personal, API or development. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/2026', '/api/', '/debug'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
