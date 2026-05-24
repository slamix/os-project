import { useEffect, useMemo, useState } from 'react';

import type { HookEvent } from '../../entities/hook/model';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

export function HooksPage() {
  const { t, formatError } = useI18n();
  const [events, setEvents] = useState<HookEvent[]>([]);
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const keyEvents = useMemo(() => events.filter((event) => event.type === 'keydown' || event.type === 'keyup'), [events]);
  const statusEvents = useMemo(() => events.filter((event) => event.type === 'status'), [events]);
  const latestKey = keyEvents[keyEvents.length - 1];

  // load подтягивает события hook-а и вычисляет текущий статус по последнему status-событию.
  const load = async () => {
    try {
      const nextEvents = await api.getHookEvents();
      setEvents(nextEvents);
      const lastStatus = [...nextEvents].reverse().find((event) => event.type === 'status');
      setRunning(lastStatus?.key === 'hook-started');
    } catch (err) {
      setError(formatError(err, 'hooks.loadError'));
    }
  };

  // start включает native hook и сразу обновляет журнал событий.
  const start = async () => {
    setError('');
    try {
      await api.startKeyboardHook();
      setRunning(true);
      setMessage(t('hooks.started'));
      await load();
    } catch (err) {
      setError(formatError(err, 'hooks.startError'));
    }
  };

  // stop выключает native hook, оставляя накопленные события доступными для просмотра.
  const stop = async () => {
    setError('');
    try {
      await api.stopKeyboardHook();
      setRunning(false);
      setMessage(t('hooks.stopped'));
      await load();
    } catch (err) {
      setError(formatError(err, 'hooks.stopError'));
    }
  };

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <Panel
      title={t('hooks.title')}
      actions={
        <div className="flex gap-2">
          <button className="rounded-md border border-blue-300 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 disabled:cursor-not-allowed disabled:opacity-60" disabled={running} onClick={start}>{t('hooks.start')}</button>
          <button className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-60" disabled={!running} onClick={stop}>{t('hooks.stop')}</button>
        </div>
      }
    >
      {message && <p className="mb-4 rounded-md bg-slate-50 p-3 text-sm text-slate-700">{message}</p>}
      {error && <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <section className="mb-5 grid gap-3 md:grid-cols-3">
        <SummaryCard label={t('hooks.status')} value={running ? t('hooks.running') : t('hooks.idle')} tone={running ? 'green' : 'slate'} />
        <SummaryCard label={t('hooks.events')} value={String(keyEvents.length)} tone="slate" />
        <SummaryCard label={t('hooks.latestKey')} value={latestKey ? latestKey.key : '-'} tone="blue" />
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
            <h3 className="text-sm font-semibold uppercase text-slate-500">{t('hooks.eventLog')}</h3>
          </div>
          <div className="max-h-[520px] overflow-auto">
            <table className="min-w-[680px] w-full border-collapse text-sm">
              <thead className="sticky top-0 bg-slate-50 text-left text-slate-600">
                <tr>
                  <th className="border-b border-slate-200 p-3">ID</th>
                  <th className="border-b border-slate-200 p-3">{t('hooks.type')}</th>
                  <th className="border-b border-slate-200 p-3">{t('hooks.key')}</th>
                  <th className="border-b border-slate-200 p-3">{t('hooks.timestamp')}</th>
                </tr>
              </thead>
              <tbody>
                {[...events].reverse().map((event) => (
                  <tr key={event.id}>
                    <td className="border-b border-slate-100 p-3 text-slate-500">{event.id}</td>
                    <td className="border-b border-slate-100 p-3"><EventTypeBadge type={event.type} /></td>
                    <td className="border-b border-slate-100 p-3 font-medium text-slate-900">{event.key}</td>
                    <td className="border-b border-slate-100 p-3 text-slate-600">{formatTime(event.timestamp)}</td>
                  </tr>
                ))}
                {events.length === 0 && (
                  <tr>
                    <td className="p-4 text-sm text-slate-500" colSpan={4}>{t('hooks.noEvents')}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="self-start rounded-md border border-slate-200 bg-white p-4">
          <h3 className="mb-3 text-sm font-semibold uppercase text-slate-500">{t('hooks.statusEvents')}</h3>
          <div className="grid gap-2">
            {[...statusEvents].reverse().slice(0, 8).map((event) => (
              <div className="rounded-md bg-slate-50 px-3 py-2 text-sm" key={event.id}>
                <p className="font-medium text-slate-800">{event.key}</p>
                <p className="mt-1 text-xs text-slate-500">{formatTime(event.timestamp)}</p>
              </div>
            ))}
          </div>
        </aside>
      </section>
    </Panel>
  );
}

function SummaryCard({ label, value, tone }: { label: string; value: string; tone: 'blue' | 'green' | 'slate' }) {
  const toneClass = {
    blue: 'bg-blue-50 text-blue-800',
    green: 'bg-emerald-50 text-emerald-800',
    slate: 'bg-slate-50 text-slate-900'
  }[tone];
  return (
    <article className={`rounded-md border border-slate-200 px-4 py-3 ${toneClass}`}>
      <p className="text-xs font-semibold uppercase opacity-70">{label}</p>
      <p className="mt-2 break-all text-lg font-semibold">{value}</p>
    </article>
  );
}

// EventTypeBadge визуально разделяет keydown, keyup и служебные события.
function EventTypeBadge({ type }: { type: string }) {
  const isDown = type === 'keydown';
  const isUp = type === 'keyup';
  const className = isDown
    ? 'bg-blue-50 text-blue-700'
    : isUp
      ? 'bg-slate-100 text-slate-700'
      : 'bg-amber-50 text-amber-700';
  return <span className={`rounded px-2 py-1 text-xs font-medium ${className}`}>{type}</span>;
}

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleTimeString();
}
