import { useDispatch, useSelector } from 'react-redux';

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
import { setCurrentPage } from '../../app/store';
import { useI18n } from '../../shared/i18n/i18n';

export function AppLayout() {
  const page = useSelector((state: RootState) => state.app.currentPage);
  const dispatch = useDispatch();
  const { locale, setLocale, t } = useI18n();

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
              onClick={() => setLocale('ru')}
            >
              {t('language.ru')}
            </button>
            <button
              className={`rounded-md border px-2 py-1 text-xs ${locale === 'en' ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-slate-700 bg-slate-900 text-slate-200'}`}
              onClick={() => setLocale('en')}
            >
              {t('language.en')}
            </button>
          </div>
        </div>
        <nav className="mt-4 flex gap-2 overflow-x-auto lg:mt-0 lg:grid lg:gap-2">
          <button className={buttonClass(page === 'files')} onClick={() => dispatch(setCurrentPage('files'))}>{t('nav.files')}</button>
          <button className={buttonClass(page === 'disks')} onClick={() => dispatch(setCurrentPage('disks'))}>{t('nav.disks')}</button>
          <button className={buttonClass(page === 'processes')} onClick={() => dispatch(setCurrentPage('processes'))}>{t('nav.processes')}</button>
          <button className={buttonClass(page === 'registry')} onClick={() => dispatch(setCurrentPage('registry'))}>{t('nav.registry')}</button>
          <button className={buttonClass(page === 'windows')} onClick={() => dispatch(setCurrentPage('windows'))}>{t('nav.windows')}</button>
          <button className={buttonClass(page === 'network')} onClick={() => dispatch(setCurrentPage('network'))}>{t('nav.network')}</button>
          <button className={buttonClass(page === 'shell')} onClick={() => dispatch(setCurrentPage('shell'))}>{t('nav.shell')}</button>
          <button className={buttonClass(page === 'hooks')} onClick={() => dispatch(setCurrentPage('hooks'))}>{t('nav.hooks')}</button>
          <button className={buttonClass(page === 'settings')} onClick={() => dispatch(setCurrentPage('settings'))}>{t('nav.settings')}</button>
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
