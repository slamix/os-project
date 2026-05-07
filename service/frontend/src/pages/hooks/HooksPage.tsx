import { useEffect, useState } from 'react';

import type { HookEvent } from '../../entities/hook/model';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

export function HooksPage() {
  const { t } = useI18n();
  const [events, setEvents] = useState<HookEvent[]>([]);
  const [message, setMessage] = useState('');

  const load = async () => {
    setEvents(await api.getHookEvents());
  };

  const start = async () => {
    await api.startKeyboardHook();
    setMessage(t('hooks.started'));
    await load();
  };

  const stop = async () => {
    await api.stopKeyboardHook();
    setMessage(t('hooks.stopped'));
    await load();
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <Panel
      title={t('hooks.title')}
      actions={<div className="flex gap-2"><button className="rounded-md border border-blue-300 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700" onClick={start}>{t('hooks.start')}</button><button className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium" onClick={stop}>{t('hooks.stop')}</button></div>}
    >
      {message && <p className="mb-4 rounded-md bg-slate-50 p-3 text-sm text-slate-700">{message}</p>}
      <div className="overflow-x-auto rounded-md border border-slate-200">
        <table className="min-w-[560px] w-full border-collapse text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr><th className="border-b border-slate-200 p-3">ID</th><th className="border-b border-slate-200 p-3">{t('hooks.type')}</th><th className="border-b border-slate-200 p-3">{t('hooks.key')}</th><th className="border-b border-slate-200 p-3">{t('hooks.timestamp')}</th></tr>
          </thead>
          <tbody>{events.map((event) => <tr key={event.id}><td className="border-b border-slate-100 p-3">{event.id}</td><td className="border-b border-slate-100 p-3">{event.type}</td><td className="border-b border-slate-100 p-3">{event.key}</td><td className="border-b border-slate-100 p-3">{event.timestamp}</td></tr>)}</tbody>
        </table>
      </div>
    </Panel>
  );
}
