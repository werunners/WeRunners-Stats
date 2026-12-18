import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import type { Locale } from '@werunners/core';
import { Footer } from '@/components/site/Footer';
import { Header } from '@/components/site/Header';
import { SITE_URL, SUPPORT_EMAIL } from '@/lib/site';
import { ANCHORS, SUPPORT, type Block } from './support.i18n';

/** Help page linked from the Strava application ("Support site for your athletes"). Static, no session, indexable. */
export const dynamicParams = false;
export const generateStaticParams = () => [{ lang: 'es' }, { lang: 'en' }];

const isLocale = (l: string): l is Locale => l === 'es' || l === 'en';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: `${lang === 'en' ? 'Help' : 'Ayuda'} · We Runners 2026 Stats`,
    alternates: {
      canonical: `${SITE_URL}/${lang}/support`,
      languages: { es: `${SITE_URL}/es/support`, en: `${SITE_URL}/en/support` },
    },
  };
}

/** **bold**, [text](url) and {email}; nothing else. */
function Rich({ text }: { text: string }) {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\[(.+?)\]\((.+?)\)|\{email\}/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = m.index;
    if (m[1]) out.push(<strong key={k}>{m[1]}</strong>);
    else if (m[2]) {
      const href = m[3] ?? '/';
      const external = href.startsWith('http');
      out.push(<a key={k} href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{m[2]}</a>);
    } else out.push(<a key={k} href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>);
    last = k + m[0].length;
  }
  out.push(text.slice(last));
  return <>{out}</>;
}

function BlockView({ block }: { block: Block }) {
  if ('p' in block) return <p><Rich text={block.p} /></p>;
  const items = ('ol' in block ? block.ol : block.ul).map((t, i) => <li key={i}><Rich text={t} /></li>);
  return 'ol' in block ? <ol>{items}</ol> : <ul>{items}</ul>;
}

export default async function SupportPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = SUPPORT[lang];
  return (
    <>
      <Header locale={lang} switchTo={{ path: `/${lang === 'es' ? 'en' : 'es'}/support`, anchors: ANCHORS }} />
      <main className="prose support">
        <p className="section__eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p><Rich text={t.intro} /></p>
        <nav aria-label={t.title} className="support__toc">
          {t.sections.map((s) => <a key={s.id} href={`#${s.id}`}>{s.title}</a>)}
        </nav>
        {t.sections.map((s) => (
          <section key={s.id} id={s.id}>
            <h2><a href={`#${s.id}`}>{s.title}</a></h2>
            {s.blocks.map((b, i) => <BlockView key={i} block={b} />)}
          </section>
        ))}
        <p className="site-muted" style={{ marginTop: 48 }}>{t.disclaimer}</p>
        <p className="site-muted">{t.updated}</p>
      </main>
      <Footer locale={lang} />
    </>
  );
}
