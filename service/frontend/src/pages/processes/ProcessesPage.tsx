import { useEffect, useState } from 'react';

import type { ProcessInfo, ThreadInfo } from '../../entities/process/model';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

export function ProcessesPage() {
  const { t } = useI18n();
  const [processes, setProcesses] = useState<ProcessInfo[]>([]);
  const [threads, setThreads] = useState<ThreadInfo[]>([]);
  const [command, setCommand] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try {
      setProcesses(await api.getProcesses());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('processes.loadError'));
    }
  };

  const start = async () => {
    await api.startProcess(command);
    setCommand('');
    await load();
  };

  const kill = async (pid: number) => {
    if (!window.confirm(t('processes.confirmKill'))) {
      return;
    }
    await api.killProcess(pid);
    await load();
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <Panel title={t('processes.title')} actions={<button className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700" onClick={load}>{t('common.refresh')}</button>}>
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <input className="rounded-md border border-slate-300 px-3 py-2" placeholder={t('processes.command')} value={command} onChange={(event) => setCommand(event.target.value)} />
        <button className="rounded-md border border-blue-300 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700" onClick={start}>{t('processes.start')}</button>
      </div>
      {error && <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="overflow-x-auto rounded-md border border-slate-200">
          <table className="min-w-[720px] w-full border-collapse text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="border-b border-slate-200 p-3">PID</th>
                <th className="border-b border-slate-200 p-3">{t('processes.name')}</th>
                <th className="border-b border-slate-200 p-3">{t('processes.parent')}</th>
                <th className="border-b border-slate-200 p-3">{t('processes.threads')}</th>
                <th className="border-b border-slate-200 p-3">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {processes.map((item) => (
                <tr key={item.pid}>
                  <td className="border-b border-slate-100 p-3">{item.pid}</td>
                  <td className="border-b border-slate-100 p-3">{item.name}</td>
                  <td className="border-b border-slate-100 p-3">{item.parentPid}</td>
                  <td className="border-b border-slate-100 p-3">{item.threads}</td>
                  <td className="flex gap-2 border-b border-slate-100 p-3">
                    <button className="rounded-md border border-slate-300 px-3 py-1.5 text-sm" onClick={() => api.getThreads(item.pid).then(setThreads)}>{t('processes.viewThreads')}</button>
                    <button className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-700" onClick={() => kill(item.pid)}>{t('processes.kill')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <aside className="rounded-md border border-slate-200 p-4">
          <h3 className="mb-3 text-sm font-semibold uppercase text-slate-500">{t('processes.threadList')}</h3>
          <ul className="grid gap-2 text-sm">{threads.map((thread) => <li className="rounded bg-slate-50 px-3 py-2" key={thread.threadId}>{thread.threadId}</li>)}</ul>
        </aside>
      </div>
    </Panel>
  );
}
