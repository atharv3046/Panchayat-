import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { en, type TranslationKeys } from './en';
import { gu } from './gu';
import { hi } from './hi';
import { mr } from './mr';

export type LanguageCode = 'en' | 'hi' | 'mr' | 'gu';

const STORAGE_KEY = 'panchayat.language';

const DICTIONARIES: Record<LanguageCode, TranslationKeys> = {
  en,
  hi,
  mr,
  gu,
};

export const LANGUAGE_OPTIONS: { code: LanguageCode; labelKey: 'en' | 'hi' | 'mr' | 'gu' }[] = [
  { code: 'en', labelKey: 'en' },
  { code: 'hi', labelKey: 'hi' },
  { code: 'mr', labelKey: 'mr' },
  { code: 'gu', labelKey: 'gu' },
];

interface LanguageContextValue {
  language: LanguageCode;
  setLanguage: (code: LanguageCode) => void;
  t: TranslationKeys;
  isLoaded: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>('en');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (!active) return;
        if (saved === 'en' || saved === 'hi' || saved === 'mr' || saved === 'gu') {
          setLanguageState(saved);
        }
      })
      .catch(() => {
        // Keep English fallback if storage cannot be read
      })
      .finally(() => {
        if (active) setIsLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const setLanguage = useCallback((code: LanguageCode) => {
    setLanguageState(code);
    AsyncStorage.setItem(STORAGE_KEY, code).catch(() => {});
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: DICTIONARIES[language],
      isLoaded,
    }),
    [language, setLanguage, isLoaded]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}
