import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import type { AppDispatch } from '../../app/store';
import { DisksPage } from '../../pages/disks/DisksPage';
import { FilesPage } from '../../pages/files/FilesPage';
import { HooksPage } from '../../pages/hooks/HooksPage';
import { NetworkPage } from '../../pages/network/NetworkPage';
import { ProcessesPage } from '../../pages/processes/ProcessesPage';
import { RegistryPage } from '../../pages/registry/RegistryPage';
import { SettingsPage } from '../../pages/settings/SettingsPage';
import { ShellPage } from '../../pages/shell/ShellPage';
import { WindowsPage } from '../../pages/windows/WindowsPage';
import type { RootState } from '../../app/store';
import { setCurrentPage, setSettings } from '../../app/store';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';

export function AppLayout() {
  const page = useSelector((state: RootState) => state.app.currentPage);
  const settings = useSelector((state: RootState) => state.app.settings);
  const dispatch = useDispatch<AppDispatch>();
  const { locale, setLocale, t } = useI18n();

  // При старте берём настройки из реестра и синхронизируем URL, тему и язык.
  useEffect(() => {
    api.getSettings().then((nextSettings) => {
      dispatch(setSettings(nextSettings));
      setLocale(nextSettings.language);
      const pathPage = toPage(window.location.pathname);
      const initialPage = pathPage ?? toPage(nextSettings.lastOpenedPage) ?? 'files';
      dispatch(setCurrentPage(initialPage));
      if (!pathPage) {
        window.history.replaceState({}, '', `/${initialPage}`);
      }
    }).catch(() => undefined);
  }, [dispatch, setLocale]);

  // Back/Forward в браузере должны переключать вкладки так же, как боковое меню.
  useEffect(() => {
    const onPopState = () => {
      dispatch(setCurrentPage(toPage(window.location.pathname) ?? 'files'));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [dispatch]);

  // Тема хранится в настройках приложения и применяется через data-theme на html.
  useEffect(() => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const dark = settings?.theme === 'dark' || (settings?.theme === 'system' && prefersDark);
    root.dataset.theme = dark ? 'dark' : 'light';
  }, [settings?.theme]);

  // navigate обновляет URL и сохраняет последнюю открытую страницу в реестр.
  const navigate = (nextPage: RootState['app']['currentPage']) => {
    dispatch(setCurrentPage(nextPage));
    window.history.pushState({}, '', `/${nextPage}`);
    if (settings) {
      void api.saveSettings({ ...settings, lastOpenedPage: `/${nextPage}` }).then((saved) => dispatch(setSettings(saved))).catch(() => undefined);
    }
  };

  // Смена языка сразу применяется в UI и сохраняется рядом с остальными настройками.
  const changeLocale = (nextLocale: 'ru' | 'en') => {
    setLocale(nextLocale);
    if (settings) {
      void api.saveSettings({ ...settings, language: nextLocale }).then((saved) => dispatch(setSettings(saved))).catch(() => undefined);
    }
  };

  const buttonClass = (active: boolean) =>
    `w-full rounded-md border px-3 py-2 text-left text-sm font-medium transition ${
      active
        ? 'border-blue-300 bg-blue-50 text-blue-700'
        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500 hover:bg-slate-800'
    }`;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="bg-slate-950 p-4 text-white lg:min-h-screen lg:p-5">
        <div className="flex items-center justify-between gap-4 lg:block">
          <h1 className="text-lg font-semibold tracking-normal lg:mb-6">{t('app.title')}</h1>
          <div className="flex items-center gap-2 lg:mb-6">
            <span className="text-xs text-slate-400">{t('language.label')}</span>
            <button
              className={`rounded-md border px-2 py-1 text-xs ${locale === 'ru' ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-slate-700 bg-slate-900 text-slate-200'}`}
              onClick={() => changeLocale('ru')}
            >
              {t('language.ru')}
            </button>
            <button
              className={`rounded-md border px-2 py-1 text-xs ${locale === 'en' ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-slate-700 bg-slate-900 text-slate-200'}`}
              onClick={() => changeLocale('en')}
            >
              {t('language.en')}
            </button>
          </div>
        </div>
        <nav className="mt-4 flex gap-2 overflow-x-auto lg:mt-0 lg:grid lg:gap-2">
          <button className={buttonClass(page === 'files')} onClick={() => navigate('files')}>{t('nav.files')}</button>
          <button className={buttonClass(page === 'disks')} onClick={() => navigate('disks')}>{t('nav.disks')}</button>
          <button className={buttonClass(page === 'processes')} onClick={() => navigate('processes')}>{t('nav.processes')}</button>
          <button className={buttonClass(page === 'registry')} onClick={() => navigate('registry')}>{t('nav.registry')}</button>
          <button className={buttonClass(page === 'windows')} onClick={() => navigate('windows')}>{t('nav.windows')}</button>
          <button className={buttonClass(page === 'network')} onClick={() => navigate('network')}>{t('nav.network')}</button>
          <button className={buttonClass(page === 'shell')} onClick={() => navigate('shell')}>{t('nav.shell')}</button>
          <button className={buttonClass(page === 'hooks')} onClick={() => navigate('hooks')}>{t('nav.hooks')}</button>
          <button className={buttonClass(page === 'settings')} onClick={() => navigate('settings')}>{t('nav.settings')}</button>
        </nav>
      </aside>
      <main className="p-4 sm:p-6 lg:p-8">
        {page === 'files' && <FilesPage />}
        {page === 'disks' && <DisksPage />}
        {page === 'processes' && <ProcessesPage />}
        {page === 'registry' && <RegistryPage />}
        {page === 'windows' && <WindowsPage />}
        {page === 'network' && <NetworkPage />}
        {page === 'shell' && <ShellPage />}
        {page === 'hooks' && <HooksPage />}
        {page === 'settings' && <SettingsPage />}
      </main>
    </div>
  );
}

// toPage сопоставляет route из адресной строки с внутренним идентификатором вкладки.
function toPage(value: string): RootState['app']['currentPage'] | null {
  const page = value.replace(/^\//, '');
  const allowed = ['files', 'disks', 'processes', 'registry', 'windows', 'network', 'shell', 'hooks', 'settings'] as const;
  return allowed.includes(page as RootState['app']['currentPage']) ? page as RootState['app']['currentPage'] : null;
}
