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
  formatError: (error: unknown, fallbackKey: TranslationKey) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: PropsWithChildren) {
  const [locale, setLocale] = useState<Locale>('ru');

  const value = useMemo<I18nContextValue>(() => ({
    locale,
    setLocale,
    t: (key) => dictionaries[locale][key] ?? dictionaries.en[key] ?? key,
    formatError: (error, fallbackKey) => translateError(error, fallbackKey, locale)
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

function translateError(error: unknown, fallbackKey: TranslationKey, locale: Locale) {
  const fallback = dictionaries[locale][fallbackKey] ?? dictionaries.en[fallbackKey] ?? fallbackKey;
  if (!(error instanceof Error) || error.message.trim() === '') {
    return fallback;
  }

  const message = error.message.trim();
  const lower = message.toLowerCase();
  const path = extractWindowsPath(message);

  const knownErrors: Array<[RegExp, string, string]> = [
    [/access is denied|permission denied|отказано в доступе/i, path ? `Нет доступа к пути ${path}.` : 'Нет доступа к выбранному ресурсу.', path ? `Access to ${path} is denied.` : 'Access to the selected resource is denied.'],
    [/cannot find the file specified|cannot find the path specified|не удается найти указанный файл|не удается найти указанный путь/i, path ? `Путь ${path} не найден.` : 'Указанный путь не найден.', path ? `Path ${path} was not found.` : 'The specified path was not found.'],
    [/file exists|already exists|уже существует/i, path ? `Путь ${path} уже существует.` : 'Такой файл или папка уже существует.', path ? `Path ${path} already exists.` : 'This file or folder already exists.'],
    [/directory not empty|папка не пуста|каталог не пуст/i, path ? `Папка ${path} не пуста.` : 'Папка не пуста.', path ? `Directory ${path} is not empty.` : 'The directory is not empty.'],
    [/operation not permitted|access violation/i, 'Операция запрещена системой или правами текущего пользователя.', 'The operation is blocked by the system or current user permissions.'],
    [/not found|404/i, 'Ресурс не найден.', 'Resource not found.'],
    [/failed to fetch|networkerror/i, 'Не удалось подключиться к backend. Проверь, что сервис запущен.', 'Failed to reach the backend. Check that the service is running.']
  ];

  for (const [pattern, ru, en] of knownErrors) {
    if (pattern.test(lower)) {
      return locale === 'ru' ? ru : en;
    }
  }

  return locale === 'ru' ? `${fallback}: ${message}` : message;
}

function extractWindowsPath(message: string) {
  return message.match(/[A-Za-z]:\\[^\n\r:]*/)?.[0]?.trim().replace(/[.,;]+$/, '');
}
