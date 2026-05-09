export type ThemeMode = 'light' | 'dark' | 'system';

export type AppSettings = {
  theme: ThemeMode;
  defaultFilePath: string;
  refreshIntervalSeconds: number;
  lastOpenedPage: string;
  allowShellConfirmations: boolean;
};
