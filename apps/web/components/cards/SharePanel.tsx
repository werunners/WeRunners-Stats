'use client';
/**
 * End of the presentation: pick one of the 4 cards and share it (spec fase 2).
 * Networks do not accept an image through a link, so each network button downloads the PNG and
 * opens the network with the text and a UTM link ready. On phones, the share sheet sends the image
 * itself (the only way to reach Instagram stories).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { cardNumbers, type Locale, type RunAggregate, type WrappedStats } from '@werunners/core';
import { track } from '@/lib/analytics';
import { shareUrl, type ShareSource } from '@/lib/site';
import { C, L } from '../charts';
import { CARDS } from './ShareCards';
import { CARD_SIZE, type CardId } from './parts';
import { cardBlob, cardFileName, downloadBlob } from './exportCard';

type Network = Exclude<ShareSource, 'share_sheet'>;
const NETWORKS: { id: Network; label: string }[] = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'x', label: 'X' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'farcaster', label: 'Farcaster' },
];

const shareText = (locale: Locale) =>
  L(
    'Así corrí en 2026, por @w3runn3rs con data de @strava\nConsigue las tuyas en:',
    'My 2026 running stats, by @w3runn3rs and powered by @strava.\nGet yours at:',
  )(locale);

/** Compose links. Facebook and LinkedIn only take the URL (they show its preview image). */
function intentUrl(net: Exclude<Network, 'instagram'>, cardId: CardId, locale: Locale): string {
  const url = shareUrl(net, cardId);
  const text = shareText(locale);
  const q = encodeURIComponent;
  switch (net) {
    case 'x': return `https://x.com/intent/post?text=${q(text)}&url=${q(url)}`;
    case 'facebook': return `https://www.facebook.com/sharer/sharer.php?u=${q(url)}`;
    case 'linkedin': return `https://www.linkedin.com/sharing/share-offsite/?url=${q(url)}`;
    case 'farcaster': return `https://farcaster.xyz/~/compose?text=${q(text)}&embeds[]=${q(url)}`;
  }
}

/** Stories on top, posts below. */
const ORDER: CardId[] = ['datos-vertical', 'dorsal-vertical', 'datos-horizontal', 'dorsal-horizontal'];

const format = (id: CardId) => (CARD_SIZE[id].w > CARD_SIZE[id].h ? 'horizontal' : 'vertical');

export function SharePanel({ agg, s, locale, width, onRestart }: {
  agg: RunAggregate; s: WrappedStats; locale: Locale; width: number; onRestart: () => void;
}) {
  const t = (es: string, en: string) => L(es, en)(locale);
  const n = useMemo(() => cardNumbers(s, locale), [s, locale]);
  const [selected, setSelected] = useState<CardId>('datos-vertical');
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const nodes = useRef<Partial<Record<CardId, HTMLDivElement | null>>>({});

  // Render the chosen card to PNG ahead of time: the share sheet must open inside the tap.
  useEffect(() => {
    let alive = true;
    setFile(null);
    const node = nodes.current[selected]?.querySelector<HTMLElement>('[data-card]');
    if (!node) return;
    const timer = setTimeout(() => {
      cardBlob(node, selected)
        .then((blob) => {
          if (!alive) return;
          const f = new File([blob], cardFileName(selected, locale), { type: 'image/png' });
          setFile(f);
          setCanShareFiles(typeof navigator.canShare === 'function' && navigator.canShare({ files: [f] }));
        })
        .catch(() => undefined);
    }, 400); // let the heatmap image settle
    return () => { alive = false; clearTimeout(timer); };
  }, [selected, locale]);

  if (s.runs === 0) {
    return <p style={{ margin: 0, color: C.muted }}>{t('Aún no hay actividades de running en 2026.', 'No running activities in 2026 yet.')}</p>;
  }

  const download = () => {
    if (!file) return false;
    downloadBlob(file, file.name);
    track('card_download', { card_id: selected, format: format(selected) });
    return true;
  };

  const shareSheet = async () => {
    if (!file) return;
    const url = shareUrl('share_sheet', selected);
    try {
      await navigator.share({ files: [file], text: `${shareText(locale)}\n${url}` });
      track('share', { method: 'native', content_type: 'card', item_id: selected });
    } catch {
      // Cancelled: no event (eventos-ga4 §share).
    }
  };

  const toNetwork = (net: Network) => {
    if (net === 'instagram') {
      if (canShareFiles) return void shareSheet();
      download();
      setNote(t('Descargamos tu imagen. Ábrela en Instagram desde tu celular y súbela a tu historia.', 'Your image is downloading. Open Instagram on your phone and add it to your story.'));
      track('share', { method: 'instagram', content_type: 'card', item_id: selected });
      return;
    }
    // Open the network inside the tap (popup blockers), then hand over the image as a download.
    window.open(intentUrl(net, selected, locale), '_blank', 'noopener,noreferrer');
    download();
    setNote(t('Descargamos tu imagen: adjúntala en tu publicación.', 'Your image is downloading: attach it to your post.'));
    track('share', { method: net, content_type: 'card', item_id: selected });
  };

  const col = (width - 12) / 2;
  const button = (primary: boolean) => ({
    padding: '12px 16px', border: primary ? 0 : `1px solid ${C.grid}`, background: primary ? C.now : 'transparent',
    color: primary ? C.bg : C.text, fontWeight: 700, fontSize: 15, cursor: file ? 'pointer' : 'wait', opacity: file ? 1 : 0.6,
  });

  return (
    <div className="wr-fade" style={{ width, display: 'flex', flexDirection: 'column', gap: 16, padding: '8px 0 32px' }}>
      <div>
        <p style={{ fontSize: 28, fontWeight: 700, margin: 0 }}>{t('Ese fue tu 2026.', 'That was your 2026.')}</p>
        <p style={{ color: C.muted, margin: '4px 0 0' }}>{t('Elige tu tarjeta y compártela.', 'Pick your card and share it.')}</p>
      </div>

      <div role="radiogroup" aria-label={t('Tarjetas', 'Cards')} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, alignItems: 'start' }}>
        {ORDER.map((id) => {
          const Component = CARDS.find((c) => c.id === id)!.Component;
          const { w, h } = CARD_SIZE[id];
          const k = (col - 4) / w;
          const on = id === selected;
          const vertical = h > w;
          const name = `${id.startsWith('datos') ? t('Datos', 'Stats') : t('Dorsal', 'Race bib')} · ${vertical ? t('Historia', 'Story') : t('Publicación', 'Post')}`;
          return (
            <button key={id} role="radio" aria-checked={on} aria-label={name} onClick={() => setSelected(id)}
              style={{ padding: 0, border: 0, background: 'none', cursor: 'pointer', width: col, display: 'flex', flexDirection: 'column', gap: 6, color: on ? C.now : C.muted, fontSize: 12, fontWeight: 700, textAlign: 'left' }}>
              <div ref={(el) => { nodes.current[id] = el; }} style={{ width: col, height: h * k + 4, overflow: 'hidden', border: `2px solid ${on ? C.now : 'rgba(175,192,227,0.35)'}`, boxShadow: on ? `0 0 18px ${C.now}66, 0 10px 24px rgba(0,0,0,0.5)` : '0 10px 24px rgba(0,0,0,0.5)', boxSizing: 'border-box', transition: 'border-color 150ms, box-shadow 150ms' }}>
                <div style={{ transform: `scale(${k})`, transformOrigin: '0 0', width: w, height: h, pointerEvents: 'none' }}>
                  <Component n={n} locale={locale} heatmap={agg.heatmap} />
                </div>
              </div>
              <span aria-hidden>{name}</span>
            </button>
          );
        })}
      </div>

      {canShareFiles && (
        <button onClick={shareSheet} disabled={!file} style={button(true)}>{t('Compartir imagen', 'Share image')}</button>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {NETWORKS.map((x) => (
          <button key={x.id} onClick={() => toNetwork(x.id)} disabled={!file} style={{ ...button(!canShareFiles && x.id === 'instagram'), flex: '1 1 30%' }}>{x.label}</button>
        ))}
      </div>
      <button onClick={download} disabled={!file} style={button(false)}>{t('Descargar PNG', 'Download PNG')}</button>
      {note && <p role="status" style={{ margin: 0, color: C.muted, fontSize: 14 }}>{note}</p>}

      <button onClick={onRestart} style={{ ...button(false), border: 0, color: C.muted, fontWeight: 500 }}>{t('Ver de nuevo', 'Watch again')}</button>
      <a href={`/${locale}/support`} style={{ textAlign: 'center', color: C.muted, fontSize: 14 }}>{t('¿Dudas? Ayuda', 'Questions? Help')}</a>
    </div>
  );
}
