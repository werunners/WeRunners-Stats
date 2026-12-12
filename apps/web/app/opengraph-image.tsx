import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { BRAND, SITE_HOST } from '@/lib/site';

/** Share image for links to the site (WhatsApp, X, LinkedIn, Facebook). Built once at build time. */
export const alt = 'We Runners · Your 2026 Running Stats';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Illustrative numbers only: round values, no athlete. */
const SAMPLE = {
  miles: '780',
  runs: '156',
  hours: '118',
  months: [62, 78, 95, 88, 110, 104, 92, 120, 131, 115, 140, 98],
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Space Grotesk as TrueType from Google Fonts; falls back to the default font if it can't be fetched. */
async function font(weight: number, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@${weight}&text=${encodeURIComponent(text)}`)
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

// Literal paths, so the build traces only these files.
const toDataUri = (buf: Buffer, type: string) => `data:${type};base64,${buf.toString('base64')}`;

export default async function OpengraphImage() {
  // og-heatmap.jpg: Chaps's own heatmap, exported by him for this image (no base map, no coordinates).
  const [bg, logo, heat, strava] = await Promise.all([
    readFile(path.join(process.cwd(), 'assets/og-bg.jpg')).then((b) => toDataUri(b, 'image/jpeg')),
    readFile(path.join(process.cwd(), 'public/brand/werunners-logo-white.svg')).then((b) => toDataUri(b, 'image/svg+xml')),
    readFile(path.join(process.cwd(), 'assets/og-heatmap.jpg')).then((b) => toDataUri(b, 'image/jpeg')),
    readFile(path.join(process.cwd(), 'public/strava/api_logo_pwrdBy_strava_stack_white.svg')).then((b) => toDataUri(b, 'image/svg+xml')),
  ]);
  const text = `We Runners Your 2026 Running Stats Connect your Strava and compare your year with 2025 ${SITE_HOST} mi runs hours Miles per month Sample ${SAMPLE.miles}${SAMPLE.runs}${SAMPLE.hours} ${MONTHS.join(' ')}`;
  const [regular, bold] = await Promise.all([font(400, text), font(700, text)]);
  const fonts = [
    ...(regular ? [{ name: 'Space Grotesk', data: regular, weight: 400 as const }] : []),
    ...(bold ? [{ name: 'Space Grotesk', data: bold, weight: 700 as const }] : []),
  ];
  const max = Math.max(...SAMPLE.months);

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', fontFamily: 'Space Grotesk', color: BRAND.offWhite }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bg} alt="" width={1200} height={669} style={{ position: 'absolute', top: 0, left: 0, objectFit: 'cover' }} />
        <div style={{ position: 'absolute', top: 0, left: 0, width: 1200, height: 630, display: 'flex', background: 'rgba(17,50,110,0.82)' }} />

        {/* Left: brand and message */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 0 56px 72px', width: 680 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt="" width={66} height={44} />
            <span style={{ fontSize: 34, fontWeight: 700 }}>We Runners</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 88, fontWeight: 700, lineHeight: 1, letterSpacing: -2 }}>Your 2026</span>
            <span style={{ fontSize: 88, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2, color: BRAND.neon }}>Running Stats</span>
            <span style={{ fontSize: 30, marginTop: 24, lineHeight: 1.3, opacity: 0.9 }}>Connect your Strava and compare your year with 2025</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
            <span style={{ fontSize: 24, opacity: 0.75 }}>{SITE_HOST}</span>
            <div style={{ width: 1, height: 36, background: 'rgba(253,249,249,0.35)' }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={strava} alt="Powered by Strava" width={117} height={40} />
          </div>
        </div>

        {/* Right: a sample card over a sample heatmap */}
        <div
          style={{
            position: 'absolute', right: 72, top: 56, width: 390, height: 518, overflow: 'hidden',
            display: 'flex', background: BRAND.navyDeep, border: `2px solid ${BRAND.blue}`,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={heat} alt="" width={390} height={518} style={{ position: 'absolute', top: 70, left: 10 }} />
          <div
            style={{
              position: 'absolute', top: 0, left: 0, width: 390, height: 518, display: 'flex',
              background: 'linear-gradient(180deg, rgba(10,30,65,0.55) 0%, rgba(10,30,65,0.15) 45%, rgba(10,30,65,0.92) 72%)',
            }}
          />
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', width: '100%', padding: '26px 30px' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <span style={{ fontSize: 15, border: `1px solid ${BRAND.levels[2]}`, color: BRAND.levels[1], padding: '3px 10px', background: 'rgba(10,30,65,0.7)' }}>Sample</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 4, gap: 10 }}>
              <span style={{ fontSize: 92, fontWeight: 700, lineHeight: 1 }}>{SAMPLE.miles}</span>
              <span style={{ fontSize: 30, color: BRAND.levels[1] }}>mi</span>
            </div>
            <div style={{ display: 'flex', gap: 34, marginTop: 18 }}>
              {[
                [SAMPLE.runs, 'runs'],
                [SAMPLE.hours, 'hours'],
              ].map(([n, l]) => (
                <div key={l} style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 40, fontWeight: 700, lineHeight: 1 }}>{n}</span>
                  <span style={{ fontSize: 18, color: BRAND.levels[1], marginTop: 4 }}>{l}</span>
                </div>
              ))}
            </div>
            <span style={{ fontSize: 16, color: BRAND.levels[1], marginTop: 'auto', marginBottom: 12 }}>Miles per month</span>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 130 }}>
              {SAMPLE.months.map((v, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1, height: Math.round((v / max) * 130),
                    background: v === max ? BRAND.neon : BRAND.levels[2],
                    borderRadius: '4px 4px 0 0',
                  }}
                />
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              {MONTHS.map((m) => (
                <span key={m} style={{ flex: 1, justifyContent: 'center', fontSize: 11, color: BRAND.levels[1] }}>{m}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
