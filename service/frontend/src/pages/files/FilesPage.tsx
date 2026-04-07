import { useEffect, useState } from 'react';

import type { FileEntry } from '../../entities/file/model';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

export function FilesPage() {
  const { t } = useI18n();
  const [path, setPath] = useState('C:\\');
  const [newDirectory, setNewDirectory] = useState('');
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [message, setMessage] = useState('');

  const load = async () => {
    setMessage('');
    try {
      setFiles(await api.getFiles(path));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('files.loadError'));
    }
  };

  const createDirectory = async () => {
    await api.createDirectory(newDirectory);
    setNewDirectory('');
    await load();
  };

  const deletePath = async (target: string) => {
    if (!window.confirm(t('files.confirmDelete'))) {
      return;
    }
    await api.deletePath(target);
    await load();
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <Panel title={t('files.title')} actions={<button className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700" onClick={load}>{t('common.refresh')}</button>}>
      <div className="mb-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        <input className="rounded-md border border-slate-300 px-3 py-2" value={path} onChange={(event) => setPath(event.target.value)} />
        <input className="rounded-md border border-slate-300 px-3 py-2" placeholder={t('files.newDirectory')} value={newDirectory} onChange={(event) => setNewDirectory(event.target.value)} />
        <button className="rounded-md border border-blue-300 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700" onClick={createDirectory}>{t('files.create')}</button>
      </div>
      {message && <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{message}</p>}
      <div className="overflow-x-auto rounded-md border border-slate-200">
        <table className="min-w-[760px] w-full border-collapse text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="border-b border-slate-200 p-3">{t('files.name')}</th>
              <th className="border-b border-slate-200 p-3">{t('files.type')}</th>
              <th className="border-b border-slate-200 p-3">{t('files.size')}</th>
              <th className="border-b border-slate-200 p-3">{t('files.modified')}</th>
              <th className="border-b border-slate-200 p-3">{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {files.map((item) => (
              <tr key={item.path}>
                <td className="border-b border-slate-100 p-3">{item.name}</td>
                <td className="border-b border-slate-100 p-3">{item.type}</td>
                <td className="border-b border-slate-100 p-3">{item.size}</td>
                <td className="border-b border-slate-100 p-3">{item.modified}</td>
                <td className="border-b border-slate-100 p-3">
                  <button className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-700" onClick={() => deletePath(item.path)}>{t('files.delete')}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
