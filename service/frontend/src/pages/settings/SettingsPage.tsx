import { useEffect, useState } from 'react';

import type { AppSettings } from '../../entities/settings/model';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

const fallback: AppSettings = {
  theme: 'system',
  defaultFilePath: 'C:\\',
  refreshIntervalSeconds: 5,
  lastOpenedPage: '/files',
  allowShellConfirmations: true
};

export function SettingsPage() {
  const { t } = useI18n();
  const [settings, setSettings] = useState<AppSettings>(fallback);
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.getSettings().then(setSettings).catch((err) => setMessage(err.message));
  }, []);

  const save = async () => {
    setMessage('');
    try {
      setSettings(await api.saveSettings(settings));
      setMessage(t('settings.saved'));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('settings.saveError'));
    }
  };

  return (
    <Panel title={t('settings.title')} actions={<button className="rounded-md border border-blue-300 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100" onClick={save}>{t('common.save')}</button>}>
      <div className="grid max-w-2xl gap-4">
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          {t('settings.theme')}
          <select className="rounded-md border border-slate-300 px-3 py-2 font-normal" value={settings.theme} onChange={(event) => setSettings({ ...settings, theme: event.target.value as AppSettings['theme'] })}>
            <option value="system">{t('settings.themeSystem')}</option>
            <option value="light">{t('settings.themeLight')}</option>
            <option value="dark">{t('settings.themeDark')}</option>
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          {t('settings.defaultFilePath')}
          <input className="rounded-md border border-slate-300 px-3 py-2 font-normal" value={settings.defaultFilePath} onChange={(event) => setSettings({ ...settings, defaultFilePath: event.target.value })} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          {t('settings.refreshInterval')}
          <input
            className="rounded-md border border-slate-300 px-3 py-2 font-normal"
            type="number"
            min={1}
            max={3600}
            value={settings.refreshIntervalSeconds}
            onChange={(event) => setSettings({ ...settings, refreshIntervalSeconds: Number(event.target.value) })}
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          {t('settings.lastOpenedPage')}
          <input className="rounded-md border border-slate-300 px-3 py-2 font-normal" value={settings.lastOpenedPage} onChange={(event) => setSettings({ ...settings, lastOpenedPage: event.target.value })} />
        </label>
        <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
          <input
            className="h-4 w-4"
            type="checkbox"
            checked={settings.allowShellConfirmations}
            onChange={(event) => setSettings({ ...settings, allowShellConfirmations: event.target.checked })}
          />
          {t('settings.shellConfirmations')}
        </label>
      </div>
      {message && <p className="mt-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
    </Panel>
  );
}
