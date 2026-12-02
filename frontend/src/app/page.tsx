import { redirect } from 'next/navigation';
import { defaultLocale } from '@/i18n/config';

export default function Page() {
  // This page should never be reached due to middleware redirect,
  // but provide a fallback redirect to default locale
  redirect(`/${defaultLocale}`);
}
