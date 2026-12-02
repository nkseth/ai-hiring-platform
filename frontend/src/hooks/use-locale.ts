'use client';

import { useParams } from 'next/navigation';
import { type Locale, defaultLocale } from '@/i18n/config';

export function useLocale(): Locale {
  const params = useParams();
  
  if (params?.locale && typeof params.locale === 'string') {
    return params.locale as Locale;
  }
  
  return defaultLocale;
}