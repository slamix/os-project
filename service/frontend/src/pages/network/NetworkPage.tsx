import { useEffect, useState } from 'react';

import type { NetworkAdapterInfo } from '../../entities/network/model';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

export function NetworkPage() {
  const { t } = useI18n();
  const [adapters, setAdapters] = useState<NetworkAdapterInfo[]>([]);
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try {
      setAdapters(await api.getNetworkAdapters());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('network.loadError'));
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <Panel title={t('network.title')} actions={<button className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700" onClick={load}>{t('common.refresh')}</button>}>
      {error && <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="grid gap-3">
        {adapters.map((adapter) => (
          <article className="rounded-md border border-slate-200 p-4" key={adapter.name}>
            <h3 className="font-semibold">{adapter.name}</h3>
            <p className="text-sm text-slate-500">{adapter.hardwareAddr || t('network.noMac')}</p>
            <p className="mt-2 text-sm text-slate-600">{adapter.flags}</p>
            <ul className="mt-3 grid gap-1 text-sm">{adapter.addresses.map((addr) => <li key={addr}>{addr}</li>)}</ul>
          </article>
        ))}
      </div>
    </Panel>
  );
}
