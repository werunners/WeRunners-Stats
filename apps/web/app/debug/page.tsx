import { notFound } from 'next/navigation';
import { Debug } from '@/components/Debug';

export const metadata = { title: 'Debug · We Runners 2026 Stats' };

/** Development only (spec §7). */
export default function DebugPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <Debug />;
}
