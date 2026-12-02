'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { type Dictionary, getDictionary } from '@/i18n/get-dictionary';
import { type Locale, defaultLocale } from '@/i18n/config';
import { useLocale } from '@/hooks/use-locale';

interface I18nContextType {
  dictionary: Dictionary | null;
  locale: Locale;
  isLoading: boolean;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

interface I18nProviderProps {
  children: React.ReactNode;
  dictionary?: Dictionary; // Accept pre-loaded dictionary from server
}

export function I18nProvider({ children, dictionary: initialDictionary }: I18nProviderProps) {
  const locale = useLocale();
  const [dictionary, setDictionary] = useState<Dictionary | null>(initialDictionary || null);
  const [isLoading, setIsLoading] = useState(!initialDictionary);
  const [currentLocale, setCurrentLocale] = useState(locale);

  useEffect(() => {
    // Load dictionary if not provided initially or when locale changes
    if (!dictionary || locale !== currentLocale) {
      const loadDictionary = async () => {
        setIsLoading(true);
        try {
          const dict = await getDictionary(locale);
          setDictionary(dict);
          setCurrentLocale(locale);
        } catch (error) {
          // eslint-disable-next-line no-console
          console.error('Failed to load dictionary:', error);
          // Fallback to default locale dictionary
          const fallbackDict = await getDictionary(defaultLocale);
          setDictionary(fallbackDict);
          setCurrentLocale(locale);
        } finally {
          setIsLoading(false);
        }
      };

      loadDictionary();
    }
  }, [locale, currentLocale, dictionary]);

  return (
    <I18nContext.Provider value={{ dictionary, locale, isLoading }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  
  if (context === undefined) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  
  return context;
}

export function useTranslation() {
  const { dictionary, isLoading } = useI18n();
  
  const t = (key: string): string => {
    if (!dictionary) {
      return key; // Return key as fallback while loading
    }
    
    const keys = key.split('.');
    let value: any = dictionary;
    
    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        return key; // Return key if translation not found
      }
    }
    
    return typeof value === 'string' ? value : key;
  };
  
  return { t, isLoading };
}