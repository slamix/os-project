export type ThemeMode = 'light' | 'dark' | 'system';
export type Language = 'ru' | 'en';

export type AppSettings = {
  theme: ThemeMode;
  language: Language;
  defaultFilePath: string;
  refreshIntervalSeconds: number;
  lastOpenedPage: string;
  allowShellConfirmations: boolean;
};
