import { type Locale } from './config';

// Import all dictionaries statically for better performance
const dictionaries = {
  en: () => import('./dictionaries/en/index').then((module) => module.default),
  es: () => import('./dictionaries/es/index').then((module) => module.default),
  fr: () => import('./dictionaries/fr/index').then((module) => module.default),
};

export const getDictionary = async (locale: Locale) => {
  try {
    return await dictionaries[locale]?.() ?? dictionaries.en();
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn(`Failed to load dictionary for locale "${locale}", falling back to English`);
    return await dictionaries.en();
  }
};

export type Dictionary = Awaited<ReturnType<typeof getDictionary>>;