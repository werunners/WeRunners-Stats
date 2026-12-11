import { notFound } from 'next/navigation';
import { ChartGallery } from '@/components/ChartGallery';

export const metadata = { title: 'Opciones gráficas · We Runners 2026 Stats' };

/** Development only, like /debug. */
export default function GraficasPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <ChartGallery />;
}
