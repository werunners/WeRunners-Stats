'use client';
import { useEffect, useRef } from 'react';
import { fromBase64, type Heatmap } from '@werunners/core';
import { BRAND } from '@/lib/site';

/** Draws the heatmap grid at any size: navy background, neon green cells with a blur glow (spec §5). */
export function drawHeatmap(canvas: HTMLCanvasElement, heatmap: Heatmap, size: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.width = size;
  canvas.height = size;
  const { w, h } = heatmap;
  const cells = fromBase64(heatmap.cells);

  const src = document.createElement('canvas');
  src.width = w;
  src.height = h;
  const sctx = src.getContext('2d')!;
  const img = sctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const v = cells[i] ?? 0;
    img.data[i * 4] = 0x63;
    img.data[i * 4 + 1] = 0xf8;
    img.data[i * 4 + 2] = 0x07;
    img.data[i * 4 + 3] = v ? 60 + Math.round((v / 255) * 195) : 0;
  }
  sctx.putImageData(img, 0, 0);

  ctx.fillStyle = BRAND.navyDeep;
  ctx.fillRect(0, 0, size, size);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // Blur radii scale with the output, so every size looks like the on-screen one.
  ctx.filter = `blur(${Math.round(size / 90)}px)`;
  ctx.drawImage(src, 0, 0, size, size);
  ctx.filter = `blur(${Math.max(1, Math.round(size / 400))}px)`;
  ctx.drawImage(src, 0, 0, size, size);
  ctx.filter = 'none';
}

/** Debug only: renders the same heatmap at `size` px and downloads it as PNG. */
export function downloadHeatmap(heatmap: Heatmap, size: number) {
  const canvas = document.createElement('canvas');
  drawHeatmap(canvas, heatmap, size);
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `we-runners-2026-heatmap-${size}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1_000);
  }, 'image/png');
}

export function HeatmapCanvas({ heatmap, size = 512 }: { heatmap: Heatmap; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawHeatmap(ref.current, heatmap, size);
  }, [heatmap, size]);
  return <canvas ref={ref} width={size} height={size} style={{ width: size, height: size, maxWidth: '100%' }} />;
}
