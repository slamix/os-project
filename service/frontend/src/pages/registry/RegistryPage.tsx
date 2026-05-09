import { useEffect, useState } from 'react';

import type { RegistryKeyInfo } from '../../entities/registry/model';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

export function RegistryPage() {
  const { t } = useI18n();
  const [root, setRoot] = useState('HKCU');
  const [path, setPath] = useState('Software');
  const [data, setData] = useState<RegistryKeyInfo | null>(null);
  const [error, setError] = useState('');

  const load = async (nextRoot = root, nextPath = path) => {
    setError('');
    try {
      setData(await api.getRegistryKey(nextRoot, nextPath));
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : t('registry.loadError'));
    }
  };

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void load(root, path);
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [root, path]);

  return (
    <Panel
      title={t('registry.title')}
      actions={<button className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700" onClick={() => load(root, path)}>{t('common.refresh')}</button>}
    >
      <div className="mb-4 grid gap-3 sm:grid-cols-[140px_minmax(0,1fr)]">
        <select className="rounded-md border border-slate-300 px-3 py-2" value={root} onChange={(event) => setRoot(event.target.value)}>
          <option value="HKCU">HKCU</option>
          <option value="HKLM">HKLM</option>
          <option value="HKCR">HKCR</option>
          <option value="HKU">HKU</option>
          <option value="HKCC">HKCC</option>
        </select>
        <input className="rounded-md border border-slate-300 px-3 py-2" value={path} onChange={(event) => setPath(event.target.value)} />
      </div>
      {error && <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {data && (
        <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
          <div className="rounded-md border border-slate-200 p-4">
            <h3 className="mb-3 text-sm font-semibold uppercase text-slate-500">{t('registry.subkeys')}</h3>
            <ul className="grid gap-2 text-sm text-slate-700">
              {data.subKeys.map((key) => (
                <li className="rounded bg-slate-50 px-3 py-2" key={key}>{key}</li>
              ))}
            </ul>
          </div>
          <div className="min-w-0">
            <h3 className="mb-3 text-sm font-semibold uppercase text-slate-500">{t('registry.values')}</h3>
            <div className="overflow-x-auto rounded-md border border-slate-200">
              <table className="min-w-[560px] w-full border-collapse text-sm">
                <thead className="bg-slate-50 text-left text-slate-600">
                  <tr>
                    <th className="border-b border-slate-200 p-3">{t('registry.name')}</th>
                    <th className="border-b border-slate-200 p-3">{t('registry.type')}</th>
                    <th className="border-b border-slate-200 p-3">{t('registry.data')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.values.map((value) => (
                    <tr key={value.name}>
                      <td className="border-b border-slate-100 p-3">{value.name}</td>
                      <td className="border-b border-slate-100 p-3">{value.type}</td>
                      <td className="border-b border-slate-100 p-3">{value.data}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}
