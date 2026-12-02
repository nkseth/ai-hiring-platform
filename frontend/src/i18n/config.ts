export const defaultLocale = 'en' as const;
export const locales = ['en', 'es', 'fr'] as const;

export type Locale = typeof locales[number];

export const localeNames: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
  fr: 'Français'
};

export const localeFlags: Record<Locale, string> = {
  en: '🇺🇸',
  es: '🇪🇸',
  fr: '🇫🇷'
};

// RTL languages
export const rtlLocales: Locale[] = [];

export function isRtlLocale(locale: string): boolean {
  return rtlLocales.includes(locale as Locale);
}

// Locale validation
export function isValidLocale(locale: string): locale is Locale {
  return locales.includes(locale as Locale);
}