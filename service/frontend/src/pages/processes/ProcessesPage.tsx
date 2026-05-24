import { useEffect, useState } from 'react';

import type { ProcessInfo, ThreadInfo } from '../../entities/process/model';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

const protectedProcessNames = new Set([
  '[system process]',
  'system',
  'secure system',
  'registry',
  'smss.exe',
  'csrss.exe',
  'wininit.exe',
  'services.exe',
  'lsass.exe',
  'winlogon.exe'
]);

export function ProcessesPage() {
  const { t, formatError } = useI18n();
  const [processes, setProcesses] = useState<ProcessInfo[]>([]);
  const [threads, setThreads] = useState<ThreadInfo[]>([]);
  const [selectedProcess, setSelectedProcess] = useState<ProcessInfo | null>(null);
  const [command, setCommand] = useState('');
  const [error, setError] = useState('');

  // load перечитывает список процессов из backend.
  const load = async () => {
    setError('');
    try {
      setProcesses(await api.getProcesses());
    } catch (err) {
      setError(formatError(err, 'processes.loadError'));
    }
  };

  const start = async () => {
    setError('');
    try {
      await api.startProcess(command);
      setCommand('');
      await load();
    } catch (err) {
      setError(formatError(err, 'processes.startError'));
    }
  };

  // kill завершает только пользовательские процессы; системные процессы блокируются на UI и backend.
  const kill = async (process: ProcessInfo) => {
    if (isProtectedProcess(process)) {
      setError(t('processes.protectedProcess'));
      return;
    }
    if (!window.confirm(t('processes.confirmKill'))) {
      return;
    }
    setError('');
    try {
      await api.killProcess(process.pid);
      setProcesses((current) => current.filter((item) => item.pid !== process.pid));
      if (selectedProcess?.pid === process.pid) {
        setSelectedProcess(null);
        setThreads([]);
      }
      window.setTimeout(() => void load(), 500);
    } catch (err) {
      setError(formatError(err, 'processes.killError'));
    }
  };

  // showThreads загружает потоки выбранного процесса в правую панель.
  const showThreads = async (process: ProcessInfo) => {
    setError('');
    setSelectedProcess(process);
    if (isProtectedProcess(process)) {
      setThreads([]);
      setError(t('processes.protectedThreads'));
      return;
    }
    try {
      const result = await api.getThreads(process.pid);
      setThreads(Array.isArray(result) ? result : []);
    } catch (err) {
      setThreads([]);
      setError(formatError(err, 'processes.threadsError'));
    }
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
      <div className="grid h-[calc(100vh-260px)] min-h-[460px] gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-h-0 overflow-auto rounded-md border border-slate-200">
          <table className="min-w-[760px] w-full border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="border-b border-slate-200 p-3">PID</th>
                <th className="border-b border-slate-200 p-3">{t('processes.name')}</th>
                <th className="border-b border-slate-200 p-3">{t('processes.parent')}</th>
                <th className="border-b border-slate-200 p-3">{t('processes.threads')}</th>
                <th className="border-b border-slate-200 p-3">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {processes.map((item) => {
                const protectedProcess = isProtectedProcess(item);
                return (
                  <tr className={selectedProcess?.pid === item.pid ? 'bg-blue-50/60' : ''} key={item.pid}>
                    <td className="border-b border-slate-100 p-3">{item.pid}</td>
                    <td className="border-b border-slate-100 p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{item.name}</span>
                        {protectedProcess && <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{t('processes.protected')}</span>}
                      </div>
                    </td>
                    <td className="border-b border-slate-100 p-3">{item.parentPid}</td>
                    <td className="border-b border-slate-100 p-3">{item.threads}</td>
                    <td className="flex gap-2 border-b border-slate-100 p-3">
                      <button
                        className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:border-blue-400 hover:text-blue-700 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
                        disabled={protectedProcess}
                        onClick={() => showThreads(item)}
                      >
                        {t('processes.viewThreads')}
                      </button>
                      <button
                        className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-700 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
                        disabled={protectedProcess}
                        onClick={() => kill(item)}
                      >
                        {t('processes.kill')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <aside className="grid min-h-0 grid-rows-[auto_auto_minmax(0,1fr)] rounded-md border border-slate-200 p-4">
          <h3 className="mb-2 text-sm font-semibold uppercase text-slate-500">{t('processes.threadList')}</h3>
          {selectedProcess && <p className="mb-3 text-sm text-slate-600">{selectedProcess.name} · PID {selectedProcess.pid}</p>}
          {threads.length > 0 ? (
            <ul className="grid min-h-0 content-start gap-2 overflow-auto text-sm">{threads.map((thread) => <li className="rounded bg-slate-50 px-3 py-2" key={thread.threadId}>{thread.threadId}</li>)}</ul>
          ) : (
            <p className="rounded-md bg-slate-50 p-3 text-sm text-slate-600">{selectedProcess ? t('processes.noThreads') : t('processes.selectProcess')}</p>
          )}
        </aside>
      </div>
    </Panel>
  );
}

// isProtectedProcess отмечает процессы Windows, которые нельзя безопасно завершать или инспектировать.
function isProtectedProcess(process: ProcessInfo) {
  return process.pid < 1000 || protectedProcessNames.has(process.name.toLowerCase());
}
