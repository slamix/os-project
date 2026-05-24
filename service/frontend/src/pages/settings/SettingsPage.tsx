import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import type { AppDispatch, RootState } from '../../app/store';
import { setSettings as setGlobalSettings } from '../../app/store';
import type { AppSettings } from '../../entities/settings/model';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

const fallback: AppSettings = {
  theme: 'system',
  language: 'ru',
  defaultFilePath: 'C:\\',
  refreshIntervalSeconds: 5,
  lastOpenedPage: '/files',
  allowShellConfirmations: true
};

export function SettingsPage() {
  const { setLocale, t, formatError } = useI18n();
  const dispatch = useDispatch<AppDispatch>();
  const globalSettings = useSelector((state: RootState) => state.app.settings);
  const [settings, setSettings] = useState<AppSettings>(globalSettings ?? fallback);
  const [message, setMessage] = useState('');

  // Настройки читаются из реестра через backend и кладутся в общий store приложения.
  useEffect(() => {
    api.getSettings().then((nextSettings) => {
      setSettings(nextSettings);
      dispatch(setGlobalSettings(nextSettings));
    }).catch((err) => setMessage(formatError(err, 'settings.loadError')));
  }, [dispatch]);

  // save сохраняет настройки в реестр и сразу применяет язык/тему на frontend.
  const save = async () => {
    setMessage('');
    try {
      const saved = await api.saveSettings(settings);
      setSettings(saved);
      setLocale(saved.language);
      dispatch(setGlobalSettings(saved));
      setMessage(t('settings.saved'));
    } catch (err) {
      setMessage(formatError(err, 'settings.saveError'));
    }
  };

  return (
    <Panel title={t('settings.title')} actions={<button className="rounded-md border border-blue-300 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100" onClick={save}>{t('common.save')}</button>}>
      <div className="mb-5 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
        <p className="font-medium text-slate-800">{t('settings.registryPath')}</p>
        <p className="mt-1 break-all">HKCU\Software\WindowsRemoteSystemExplorer</p>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <SettingField label={t('settings.theme')} hint={t('settings.themeHint')}>
          <select className="rounded-md border border-slate-300 px-3 py-2 font-normal" value={settings.theme} onChange={(event) => setSettings({ ...settings, theme: event.target.value as AppSettings['theme'] })}>
            <option value="system">{t('settings.themeSystem')}</option>
            <option value="light">{t('settings.themeLight')}</option>
            <option value="dark">{t('settings.themeDark')}</option>
          </select>
        </SettingField>

        <SettingField label={t('settings.language')} hint={t('settings.languageHint')}>
          <select className="rounded-md border border-slate-300 px-3 py-2 font-normal" value={settings.language} onChange={(event) => setSettings({ ...settings, language: event.target.value as AppSettings['language'] })}>
            <option value="ru">{t('language.ru')}</option>
            <option value="en">{t('language.en')}</option>
          </select>
        </SettingField>

        <SettingField label={t('settings.defaultFilePath')} hint={t('settings.defaultFilePathHint')}>
          <input className="rounded-md border border-slate-300 px-3 py-2 font-normal" value={settings.defaultFilePath} onChange={(event) => setSettings({ ...settings, defaultFilePath: event.target.value })} />
        </SettingField>

        <SettingField label={t('settings.refreshInterval')} hint={t('settings.refreshIntervalHint')}>
          <input
            className="rounded-md border border-slate-300 px-3 py-2 font-normal"
            type="number"
            min={1}
            max={3600}
            value={settings.refreshIntervalSeconds}
            onChange={(event) => setSettings({ ...settings, refreshIntervalSeconds: Number(event.target.value) })}
          />
        </SettingField>

        <SettingField label={t('settings.lastOpenedPage')} hint={t('settings.lastOpenedPageHint')}>
          <select className="rounded-md border border-slate-300 px-3 py-2 font-normal" value={settings.lastOpenedPage} onChange={(event) => setSettings({ ...settings, lastOpenedPage: event.target.value })}>
            {['/files', '/disks', '/processes', '/registry', '/windows', '/network', '/shell', '/hooks', '/settings'].map((page) => <option key={page} value={page}>{page}</option>)}
          </select>
        </SettingField>

        <label className="flex items-start gap-3 rounded-md border border-slate-200 bg-white p-4 text-sm font-medium text-slate-700 xl:col-span-2">
          <input
            className="mt-1 h-4 w-4"
            type="checkbox"
            checked={settings.allowShellConfirmations}
            onChange={(event) => setSettings({ ...settings, allowShellConfirmations: event.target.checked })}
          />
          <span>
            <span className="block">{t('settings.shellConfirmations')}</span>
            <span className="mt-1 block font-normal text-slate-500">{t('settings.shellConfirmationsHint')}</span>
          </span>
        </label>
      </div>
      {message && <p className="mt-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
    </Panel>
  );
}

// SettingField задаёт единый вид для поля настройки: название, подсказка и контрол.
function SettingField({ label, hint, children }: { label: string; hint: string; children: ReactNode }) {
  return (
    <label className="grid gap-2 rounded-md border border-slate-200 bg-white p-4 text-sm font-medium text-slate-700">
      <span>{label}</span>
      <span className="font-normal text-slate-500">{hint}</span>
      {children}
    </label>
  );
}
