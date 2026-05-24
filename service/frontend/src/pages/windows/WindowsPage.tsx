import { useEffect, useMemo, useState } from 'react';

import type { LaunchableApp, NativeWindow } from '../../entities/window/model';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

export function WindowsPage() {
  const { t, formatError } = useI18n();
  const [windows, setWindows] = useState<NativeWindow[]>([]);
  const [apps, setApps] = useState<LaunchableApp[]>([]);
  const [error, setError] = useState('');

  // load одновременно обновляет список текущих окон и список приложений, которые можно запустить.
  const load = async () => {
    setError('');
    try {
      const [nextWindows, nextApps] = await Promise.all([api.getWindows(), api.getLaunchableApps()]);
      setWindows(nextWindows);
      setApps(nextApps);
    } catch (err) {
      setError(formatError(err, 'windows.loadError'));
    }
  };

  const unopenedApps = useMemo(
    () => apps.filter((app) => !windows.some((item) => matchesApp(item, app))),
    [apps, windows]
  );

  // setVisible показывает или скрывает окно через native HWND.
  const setVisible = async (hwnd: number, visible: boolean) => {
    if (!window.confirm(visible ? t('windows.confirmShow') : t('windows.confirmHide'))) {
      return;
    }
    setError('');
    try {
      if (visible) {
        await api.showWindow(hwnd);
      } else {
        await api.hideWindow(hwnd);
      }
      await load();
    } catch (err) {
      setError(formatError(err, 'windows.loadError'));
    }
  };

  // closeWindow отправляет WM_CLOSE и оптимистично убирает строку из таблицы.
  const closeWindow = async (hwnd: number) => {
    if (!window.confirm(t('windows.confirmClose'))) {
      return;
    }
    setError('');
    try {
      await api.closeWindow(hwnd);
      setWindows((current) => current.filter((item) => item.hwnd !== hwnd));
      window.setTimeout(() => void load(), 500);
    } catch (err) {
      setError(formatError(err, 'windows.loadError'));
    }
  };

  const launch = async (command: string) => {
    setError('');
    try {
      await api.shellExecute(command);
      window.setTimeout(() => void load(), 800);
    } catch (err) {
      setError(formatError(err, 'windows.loadError'));
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="grid gap-5">
      <Panel title={t('windows.runningTitle')} actions={<button className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700" onClick={load}>{t('common.refresh')}</button>}>
        {error && <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="max-h-[50vh] min-h-[260px] overflow-auto rounded-md border border-slate-200">
          <table className="min-w-[760px] w-full border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="border-b border-slate-200 p-3">{t('windows.hwnd')}</th>
                <th className="border-b border-slate-200 p-3">{t('windows.windowTitle')}</th>
                <th className="border-b border-slate-200 p-3">{t('windows.pid')}</th>
                <th className="border-b border-slate-200 p-3">{t('windows.minimized')}</th>
                <th className="border-b border-slate-200 p-3">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {windows.map((item) => (
                <tr key={item.hwnd}>
                  <td className="border-b border-slate-100 p-3">{item.hwnd}</td>
                  <td className="border-b border-slate-100 p-3">{item.title}</td>
                  <td className="border-b border-slate-100 p-3">{item.pid}</td>
                  <td className="border-b border-slate-100 p-3">{item.minimized ? t('common.yes') : t('common.no')}</td>
                  <td className="flex flex-wrap gap-2 border-b border-slate-100 p-3">
                    <button className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:border-blue-400 hover:text-blue-700" onClick={() => setVisible(item.hwnd, true)}>{t('windows.show')}</button>
                    <button className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:border-red-400 hover:text-red-700" onClick={() => setVisible(item.hwnd, false)}>{t('windows.hide')}</button>
                    <button className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50" onClick={() => closeWindow(item.hwnd)}>{t('windows.close')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title={t('windows.launchTitle')}>
        <div className="max-h-[36vh] min-h-[180px] overflow-auto pr-1">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {unopenedApps.map((app) => (
            <article className="rounded-md border border-slate-200 p-4" key={app.id}>
              <h3 className="font-semibold text-slate-900">{app.name}</h3>
              <p className="mt-1 text-sm text-slate-500">{app.command}</p>
              <button className="mt-4 rounded-md border border-blue-300 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100" onClick={() => launch(app.command)}>{t('windows.launch')}</button>
            </article>
          ))}
          </div>
        </div>
        {unopenedApps.length === 0 && <p className="rounded-md bg-slate-50 p-3 text-sm text-slate-600">{t('windows.noLaunchableApps')}</p>}
      </Panel>
    </div>
  );
}

// matchesApp связывает запущенное окно с карточкой приложения по настроенным фрагментам заголовка.
function matchesApp(windowInfo: NativeWindow, app: LaunchableApp) {
  const title = windowInfo.title.toLowerCase();
  return app.matchNames.some((name) => title.includes(name.toLowerCase()));
}
