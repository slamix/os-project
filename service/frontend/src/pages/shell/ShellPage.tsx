import { useState } from 'react';
import { useSelector } from 'react-redux';

import type { RootState } from '../../app/store';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

export function ShellPage() {
  const { t } = useI18n();
  const settings = useSelector((state: RootState) => state.app.settings);
  const [target, setTarget] = useState('notepad.exe');
  const [message, setMessage] = useState('');

  const execute = async () => {
    setMessage('');
    if (settings?.allowShellConfirmations && !window.confirm(t('shell.confirmExecute'))) {
      return;
    }
    try {
      await api.shellExecute(target);
      setMessage(t('shell.executed'));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('shell.error'));
    }
  };

  return (
    <Panel title={t('shell.title')} actions={<button className="rounded-md border border-blue-300 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700" onClick={execute}>{t('shell.execute')}</button>}>
      <input className="w-full max-w-2xl rounded-md border border-slate-300 px-3 py-2" value={target} onChange={(event) => setTarget(event.target.value)} />
      {message && <p className="mt-4 rounded-md bg-slate-50 p-3 text-sm text-slate-700">{message}</p>}
    </Panel>
  );
}
