import { match as matchLocale } from '@formatjs/intl-localematcher';
import Negotiator from 'negotiator';
import { type Locale, locales, defaultLocale } from './config';

export function getLocale(request: Request): Locale {
  // Negotiator expects plain object, so we transform headers
  const negotiatorHeaders: Record<string, string> = {};
  
  // Check if headers is iterable (Headers object)
  if (request.headers && typeof request.headers.forEach === 'function') {
    request.headers.forEach((value, key) => (negotiatorHeaders[key] = value));
  } else if (request.headers) {
    // Fallback for plain object headers
    Object.assign(negotiatorHeaders, request.headers);
  }

  // Use intl-localematcher for better locale matching
  let detectedLocale: string;
  
  try {
    const languages = new Negotiator({ headers: negotiatorHeaders }).languages();
    detectedLocale = matchLocale(languages, locales as any, defaultLocale);
  } catch {
    detectedLocale = defaultLocale;
  }
  
  return detectedLocale as Locale;
}

export function getLocaleFromPathname(pathname: string): Locale | null {
  const segments = pathname.split('/');
  const potentialLocale = segments[1];
  
  if (potentialLocale && locales.includes(potentialLocale as Locale)) {
    return potentialLocale as Locale;
  }
  
  return null;
}

export function removeLocaleFromPathname(pathname: string): string {
  const segments = pathname.split('/');
  const potentialLocale = segments[1];
  
  if (potentialLocale && locales.includes(potentialLocale as Locale)) {
    return '/' + segments.slice(2).join('/');
  }
  
  return pathname;
}

export function addLocaleToPathname(pathname: string, locale: Locale): string {
  // Remove leading slash and add locale
  const cleanPath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
  return `/${locale}/${cleanPath}`;
}