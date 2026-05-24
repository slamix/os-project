import { useEffect, useState } from 'react';

import type { RegistryKeyInfo } from '../../entities/registry/model';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

export function RegistryPage() {
  const { t, formatError } = useI18n();
  const [root, setRoot] = useState('HKCU');
  const [path, setPath] = useState('Software');
  const [data, setData] = useState<RegistryKeyInfo | null>(null);
  const [error, setError] = useState('');

  // load читает выбранный ключ реестра и обновляет обе панели: подключи и значения.
  const load = async (nextRoot = root, nextPath = path) => {
    setError('');
    try {
      setData(await api.getRegistryKey(nextRoot, nextPath));
    } catch (err) {
      setData(null);
      setError(formatError(err, 'registry.loadError'));
    }
  };

  // openSubKey добавляет выбранный подключ к текущему пути.
  const openSubKey = (key: string) => {
    setPath(path ? `${path}\\${key}` : key);
  };

  const goUp = () => {
    const index = path.lastIndexOf('\\');
    setPath(index >= 0 ? path.slice(0, index) : '');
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
      <div className="mb-4 grid gap-3 sm:grid-cols-[140px_auto_minmax(0,1fr)]">
        <select className="rounded-md border border-slate-300 px-3 py-2" value={root} onChange={(event) => setRoot(event.target.value)}>
          <option value="HKCU">HKCU</option>
          <option value="HKLM">HKLM</option>
          <option value="HKCR">HKCR</option>
          <option value="HKU">HKU</option>
          <option value="HKCC">HKCC</option>
        </select>
        <button className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:border-blue-400 hover:text-blue-700" onClick={goUp}>{t('registry.up')}</button>
        <input className="min-w-0 rounded-md border border-slate-300 px-3 py-2" value={path} onChange={(event) => setPath(event.target.value)} />
      </div>
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        <button className="rounded-md border border-slate-200 px-2 py-1 text-slate-600 hover:border-blue-300 hover:text-blue-700" onClick={() => setPath('')}>{root}</button>
        {registryPathParts(path).map((part) => (
          <button className="max-w-full truncate rounded-md border border-slate-200 px-2 py-1 text-slate-600 hover:border-blue-300 hover:text-blue-700" key={part.path} onClick={() => setPath(part.path)}>
            {part.label}
          </button>
        ))}
      </div>
      {error && <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {data && (
        <div className="grid h-[calc(100vh-300px)] min-h-[420px] gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)] rounded-md border border-slate-200 p-4">
            <h3 className="mb-3 text-sm font-semibold uppercase text-slate-500">{t('registry.subkeys')}</h3>
            <ul className="grid min-h-0 content-start gap-2 overflow-auto pr-1 text-sm text-slate-700">
              {data.subKeys.map((key) => (
                <li key={key}>
                  <button className="w-full truncate rounded bg-slate-50 px-3 py-2 text-left hover:bg-blue-50 hover:text-blue-700" onClick={() => openSubKey(key)}>
                    {key}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)]">
            <h3 className="mb-3 text-sm font-semibold uppercase text-slate-500">{t('registry.values')}</h3>
            <div className="min-h-0 overflow-auto rounded-md border border-slate-200">
              <table className="min-w-[560px] w-full border-collapse text-sm">
                <thead className="sticky top-0 z-10 bg-slate-50 text-left text-slate-600">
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
                      <td className="max-w-[640px] break-words border-b border-slate-100 p-3">{value.data}</td>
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

// registryPathParts строит хлебные крошки для навигации по пути реестра.
function registryPathParts(path: string) {
  const parts = path.split('\\').filter(Boolean);
  let current = '';
  return parts.map((part) => {
    current = current ? `${current}\\${part}` : part;
    return { label: part, path: current };
  });
}
