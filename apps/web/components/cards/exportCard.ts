'use client';
import { toBlob } from 'html-to-image';
import type { Locale } from '@werunners/core';
import { CARD_SIZE, type CardId } from './parts';

export const cardFileName = (id: CardId, locale: Locale) => `we-runners-2026-${id}-${locale}.png`;

/** Waits for the web font and every image inside the card (logos, heatmap) before drawing it. */
async function ready(node: HTMLElement) {
  await document.fonts.ready;
  await Promise.all(
    [...node.querySelectorAll('img')].map((img) => (img.complete ? img.decode().catch(() => undefined) : new Promise((r) => { img.onload = img.onerror = r; }))),
  );
}

/**
 * Renders a card node to a PNG at its exact size (1080×1920 or 1200×675), pixelRatio 1.
 * Runs in the browser: the image never goes through our server.
 */
export async function cardBlob(node: HTMLElement, id: CardId): Promise<Blob> {
  await ready(node);
  const { w, h } = CARD_SIZE[id];
  const opts = { width: w, height: h, pixelRatio: 1, canvasWidth: w, canvasHeight: h, style: { transform: 'none' } };
  // First pass warms html-to-image's font and image cache (Safari sometimes drops them on the first draw).
  await toBlob(node, opts).catch(() => null);
  const blob = await toBlob(node, opts);
  if (!blob) throw new Error('Could not render the card.');
  return blob;
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2_000);
}
