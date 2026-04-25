import { useEffect, useState } from 'react';

import type { NativeWindow } from '../../entities/window/model';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

export function WindowsPage() {
  const { t } = useI18n();
  const [windows, setWindows] = useState<NativeWindow[]>([]);
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try {
      setWindows(await api.getWindows());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('windows.loadError'));
    }
  };

  const setVisible = async (hwnd: number, visible: boolean) => {
    if (!window.confirm(visible ? t('windows.confirmShow') : t('windows.confirmHide'))) {
      return;
    }
    if (visible) {
      await api.showWindow(hwnd);
    } else {
      await api.hideWindow(hwnd);
    }
    await load();
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <Panel title={t('windows.title')} actions={<button className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700" onClick={load}>{t('common.refresh')}</button>}>
      {error && <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="overflow-x-auto rounded-md border border-slate-200">
        <table className="min-w-[720px] w-full border-collapse text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="border-b border-slate-200 p-3">{t('windows.hwnd')}</th>
              <th className="border-b border-slate-200 p-3">{t('windows.windowTitle')}</th>
              <th className="border-b border-slate-200 p-3">{t('windows.pid')}</th>
              <th className="border-b border-slate-200 p-3">{t('windows.visible')}</th>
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
                <td className="border-b border-slate-100 p-3">{item.visible ? t('common.yes') : t('common.no')}</td>
                <td className="border-b border-slate-100 p-3">{item.minimized ? t('common.yes') : t('common.no')}</td>
                <td className="flex gap-2 border-b border-slate-100 p-3">
                  <button className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:border-blue-400 hover:text-blue-700" onClick={() => setVisible(item.hwnd, true)}>{t('windows.show')}</button>
                  <button className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:border-red-400 hover:text-red-700" onClick={() => setVisible(item.hwnd, false)}>{t('windows.hide')}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
