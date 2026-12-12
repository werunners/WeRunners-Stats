import { notFound } from 'next/navigation';
import { CardsLab } from '@/components/cards/CardsLab';

export const metadata = { title: 'Tarjetas · We Runners 2026 Stats' };

/** Development only, like /debug: the 4 share cards in ES/EN with real data and test fixtures. */
export default function TarjetasPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <CardsLab />;
}
