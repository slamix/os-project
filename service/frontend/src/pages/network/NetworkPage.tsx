import { useEffect, useMemo, useState } from 'react';

import type { DNSLookupResult, NetworkAdapterInfo, PingResult, TCPCheckResult } from '../../entities/network/model';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

type Tool = 'ping' | 'dns' | 'tcp';

export function NetworkPage() {
  const { t, formatError } = useI18n();
  const [adapters, setAdapters] = useState<NetworkAdapterInfo[]>([]);
  const [error, setError] = useState('');
  const [tool, setTool] = useState<Tool>('ping');
  const [host, setHost] = useState('google.com');
  const [port, setPort] = useState('443');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PingResult | DNSLookupResult | TCPCheckResult | null>(null);

  // Адаптеры разделены на реальные сетевые интерфейсы и локальный loopback.
  const activeAdapters = useMemo(() => adapters.filter((adapter) => !isLoopback(adapter)), [adapters]);
  const loopbackAdapters = useMemo(() => adapters.filter(isLoopback), [adapters]);
  const runningAdapters = useMemo(() => adapters.filter((adapter) => adapter.flags.includes('running')), [adapters]);
  const primaryIPv4 = useMemo(() => {
    for (const adapter of activeAdapters) {
      const address = adapter.addresses.find((item) => item.includes('.') && !item.includes(':'));
      if (address) {
        return address;
      }
    }
    return '-';
  }, [activeAdapters]);

  const load = async () => {
    setError('');
    try {
      setAdapters(await api.getNetworkAdapters());
    } catch (err) {
      setError(formatError(err, 'network.loadError'));
    }
  };

  // runDiagnostic запускает выбранный инструмент диагностики через backend API.
  const runDiagnostic = async () => {
    setError('');
    setResult(null);
    setBusy(true);
    try {
      if (tool === 'ping') {
        setResult(await api.pingHost(host));
      } else if (tool === 'dns') {
        setResult(await api.lookupDNS(host));
      } else {
        setResult(await api.checkTCP(host, Number(port)));
      }
    } catch (err) {
      setError(formatError(err, 'network.diagnosticError'));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 5000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <Panel
      title={t('network.title')}
      actions={<button className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700" onClick={load}>{t('common.refresh')}</button>}
    >
      {error && <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <section className="mb-5 grid gap-3 lg:grid-cols-3">
        <SummaryStat label={t('network.activeAdapters')} value={String(activeAdapters.length)} detail={`${runningAdapters.length} ${t('network.runningStatus')}`} />
        <SummaryStat label="Primary IPv4" value={primaryIPv4} detail="Local network address" />
        <SummaryStat label={t('network.localAdapters')} value={String(loopbackAdapters.length)} detail="127.0.0.1 / ::1" />
      </section>

      <section className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_440px]">
        <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)]">
          <SectionHeader title={t('network.activeAdapters')} />
          <div className="mt-3 grid h-[560px] min-h-0 content-start gap-4 overflow-auto pr-1">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(360px,100%),1fr))] gap-3">
              {activeAdapters.map((adapter) => <AdapterCard adapter={adapter} key={adapter.name} />)}
              {activeAdapters.length === 0 && <EmptyState text={t('network.noActiveAdapters')} />}
            </div>

            {loopbackAdapters.length > 0 && (
            <div>
              <SectionHeader title={t('network.localAdapters')} />
              <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(360px,100%),1fr))] gap-3">
                {loopbackAdapters.map((adapter) => <AdapterCard adapter={adapter} key={adapter.name} muted />)}
              </div>
            </div>
            )}
          </div>
        </div>

        <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)]">
          <SectionHeader title={t('network.diagnostics')} />
          <aside className="mt-3 grid h-[560px] grid-rows-[auto_minmax(0,1fr)] self-start rounded-md border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)]">
            <div>
              <div className="mb-4 grid grid-cols-3 rounded-md border border-slate-200 bg-slate-50 p-1 text-sm">
                <button className={toolButtonClass(tool === 'ping')} onClick={() => setTool('ping')}>Ping</button>
                <button className={toolButtonClass(tool === 'dns')} onClick={() => setTool('dns')}>DNS</button>
                <button className={toolButtonClass(tool === 'tcp')} onClick={() => setTool('tcp')}>TCP</button>
              </div>

              <div className="grid gap-3">
                <label className="grid gap-1 text-sm">
                  <span className="font-medium text-slate-600">{t('network.host')}</span>
                  <input className="rounded-md border border-slate-300 px-3 py-2" value={host} onChange={(event) => setHost(event.target.value)} />
                </label>
                {tool === 'tcp' && (
                  <label className="grid gap-1 text-sm">
                    <span className="font-medium text-slate-600">{t('network.port')}</span>
                    <input className="rounded-md border border-slate-300 px-3 py-2" min="1" max="65535" type="number" value={port} onChange={(event) => setPort(event.target.value)} />
                  </label>
                )}
                <button className="rounded-md border border-blue-300 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:border-blue-500 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60" disabled={busy || host.trim() === ''} onClick={runDiagnostic}>
                  {busy ? t('network.running') : t('network.run')}
                </button>
              </div>
            </div>

            <div className="min-h-0 overflow-hidden">
              <DiagnosticResult result={result} />
            </div>
          </div>
          </aside>
        </div>
      </section>
    </Panel>
  );
}

function SummaryStat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <article className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-2 break-all text-lg font-semibold text-slate-950">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </article>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <h3 className="text-sm font-semibold uppercase text-slate-500">{title}</h3>;
}

function EmptyState({ text }: { text: string }) {
  return <p className="rounded-md bg-slate-50 p-3 text-sm text-slate-600">{text}</p>;
}

// AdapterCard показывает один сетевой интерфейс, сохраняя длинные IPv6/MAC в пределах карточки.
function AdapterCard({ adapter, muted = false }: { adapter: NetworkAdapterInfo; muted?: boolean }) {
  const { t } = useI18n();
  const ipv4 = adapter.addresses.filter((address) => address.includes('.') && !address.includes(':'));
  const ipv6 = adapter.addresses.filter((address) => address.includes(':'));
  const flags = adapter.flags.split('|').filter(Boolean);
  const running = adapter.flags.includes('running');

  return (
    <article className={`rounded-md border p-4 ${muted ? 'border-slate-200 bg-slate-50' : 'border-slate-200 bg-white shadow-sm'}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="truncate font-semibold text-slate-950">{adapter.name}</h4>
          <p className="mt-1 break-all text-sm text-slate-500">{adapter.hardwareAddr || t('network.noMac')}</p>
        </div>
        <span className={`shrink-0 rounded px-2 py-1 text-xs font-medium ${running ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
          {running ? t('network.runningStatus') : t('network.inactiveStatus')}
        </span>
      </div>

      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <AddressGroup label="IPv4" values={ipv4} />
        <AddressGroup label="IPv6" values={ipv6} />
      </div>

      <div className="mt-4 flex flex-wrap gap-1">
        {flags.map((flag) => <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600" key={flag}>{flag}</span>)}
      </div>
    </article>
  );
}

function AddressGroup({ label, values }: { label: string; values: string[] }) {
  return (
    <div className="min-w-0 rounded-md bg-slate-50 p-3">
      <p className="mb-1 text-xs font-semibold uppercase text-slate-400">{label}</p>
      {values.length > 0 ? values.map((value) => <p className="break-all text-slate-700" key={value}>{value}</p>) : <p className="text-slate-400">-</p>}
    </div>
  );
}

// DiagnosticResult держит вывод ping/DNS/TCP внутри фиксированной области со своим скроллом.
function DiagnosticResult({ result }: { result: PingResult | DNSLookupResult | TCPCheckResult | null }) {
  const { formatError } = useI18n();

  if (!result) {
    return <div className="mt-4 rounded-md bg-slate-50 p-4 text-sm text-slate-500">Run a diagnostic to see the result here.</div>;
  }

  if ('output' in result) {
    const lines = result.output.split(/\r?\n/).filter((line) => line.trim() !== '');
    return (
      <div className="mt-4 flex h-[260px] flex-col overflow-hidden rounded-md border border-slate-200">
        <ResultHeader ok={result.success} text={`${result.success ? 'OK' : 'Failed'} - ${result.duration}`} />
        <div className="min-h-0 flex-1 overflow-auto p-3">
          <div className="grid gap-1 font-mono text-xs leading-5 text-slate-700">
            {lines.map((line, index) => <p className="break-words rounded bg-slate-50 px-2 py-1" key={`${line}-${index}`}>{line}</p>)}
          </div>
        </div>
      </div>
    );
  }

  if ('addresses' in result) {
    return (
      <div className="mt-4 flex h-[260px] flex-col overflow-hidden rounded-md border border-slate-200">
        <ResultHeader ok text={result.host} />
        <ul className="grid min-h-0 flex-1 content-start gap-2 overflow-auto p-3 text-sm">
          {result.addresses.map((address) => <li className="break-all rounded bg-slate-50 px-3 py-2" key={address}>{address}</li>)}
        </ul>
      </div>
    );
  }

  return (
    <div className="mt-4 max-h-[260px] overflow-auto rounded-md border border-slate-200">
      <ResultHeader ok={result.open} text={`${result.host}:${result.port} - ${result.open ? 'open' : 'closed'} - ${result.duration}`} />
      {result.error && <p className="break-words p-3 text-xs text-red-700">{formatError(new Error(result.error), 'network.diagnosticError')}</p>}
    </div>
  );
}

function ResultHeader({ ok, text }: { ok: boolean; text: string }) {
  return (
    <div className={`rounded-t-md px-3 py-2 text-sm font-medium ${ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
      {text}
    </div>
  );
}

function isLoopback(adapter: NetworkAdapterInfo) {
  return adapter.flags.includes('loopback') || adapter.name.toLowerCase().includes('loopback');
}

function toolButtonClass(active: boolean) {
  return `rounded px-3 py-2 font-medium ${active ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-blue-700'}`;
}
