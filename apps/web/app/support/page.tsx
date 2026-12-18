import { redirect } from 'next/navigation';
import { getLocale } from '@/lib/locale';

/** The URL in the Strava application: sends you to /es/support or /en/support (your choice, else your browser's language). */
export default async function SupportRedirect() {
  redirect(`/${await getLocale()}/support`);
}
