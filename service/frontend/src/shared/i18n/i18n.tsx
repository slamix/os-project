import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

import en from './en.json';
import ru from './ru.json';

type Locale = 'en' | 'ru';
type Dictionary = typeof en;
type TranslationKey = keyof Dictionary;

const dictionaries: Record<Locale, Dictionary> = { en, ru };

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: PropsWithChildren) {
  const [locale, setLocale] = useState<Locale>('ru');

  const value = useMemo<I18nContextValue>(() => ({
    locale,
    setLocale,
    t: (key) => dictionaries[locale][key] ?? dictionaries.en[key] ?? key
  }), [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return context;
}
