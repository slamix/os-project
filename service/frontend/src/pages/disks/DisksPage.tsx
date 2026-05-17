import { useEffect, useState } from 'react';

import type { DiskInfo } from '../../entities/disk/model';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

const gib = (value: number) => `${(value / 1024 / 1024 / 1024).toFixed(1)} GiB`;

export function DisksPage() {
  const { t } = useI18n();
  const [disks, setDisks] = useState<DiskInfo[]>([]);
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try {
      setDisks(await api.getDisks());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('disks.loadError'));
    }
  };

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => {
      void load();
    }, 2000);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <Panel title={t('disks.title')} actions={<button className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700" onClick={load}>{t('common.refresh')}</button>}>
      {error && <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {disks.map((disk) => (
          <article className="rounded-md border border-slate-200 p-4" key={disk.name}>
            <h3 className="text-lg font-semibold">{disk.name}</h3>
            <p className="mt-1 text-sm text-slate-500">{disk.type}</p>
            <dl className="mt-4 grid gap-2 text-sm">
              <div className="flex justify-between"><dt>{t('disks.total')}</dt><dd>{gib(disk.totalBytes)}</dd></div>
              <div className="flex justify-between"><dt>{t('disks.free')}</dt><dd>{gib(disk.freeBytes)}</dd></div>
              <div className="flex justify-between"><dt>{t('disks.used')}</dt><dd>{gib(disk.usedBytes)}</dd></div>
            </dl>
          </article>
        ))}
      </div>
    </Panel>
  );
}
